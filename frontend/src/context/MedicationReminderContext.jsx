import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BellRing, X } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useDisplayPreferences } from './DisplayPreferences';
import client from '../api/client';
import { automaticReminderTimes, dhakaDate, dueMedicationReminders, medicationCourse } from '../medicationReminders';

const ReminderContext = createContext(null);

function readSettings(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? {};
  } catch {
    return {};
  }
}

function reviewedCourseKey(documentId, name) {
  return `reviewed/${documentId}/${name.trim().toLowerCase()}`;
}

function courseFor(medicine, overrides) {
  const key = medicine.prescription?.id == null ? null
    : reviewedCourseKey(medicine.prescription.id, medicine.medicineName);
  return key && Object.hasOwn(overrides[key] ?? {}, 'course')
    ? overrides[key].course : overrides[medicine.id]?.course;
}

function schedulesFor(medications, overrides) {
  return Object.fromEntries(medications.map((medicine) => {
    return [medicine.id, {
      name: medicine.medicineName,
      times: automaticReminderTimes(medicine),
      course: courseFor(medicine, overrides),
    }];
  }));
}

function playAlarm(audio) {
  if (audio?.state !== 'running') return;
  [0, .3, .6, 1.05, 1.35, 1.65].forEach((delay, index) => {
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = index % 2 === 0 ? 880 : 1175;
    volume.gain.setValueAtTime(.001, start);
    volume.gain.exponentialRampToValueAtTime(.55, start + .025);
    volume.gain.exponentialRampToValueAtTime(.001, start + .24);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + .25);
  });
}

function AccountReminders({ children, account }) {
  const { t } = useDisplayPreferences();
  const reminderTitle = t('ওষুধের রিমাইন্ডার', 'Medication reminder');
  const { pathname } = useLocation();
  const settingsKey = `curovia_med_reminders_${account}`;
  const firedKey = `${settingsKey}_fired`;
  const soundKey = `${settingsKey}_sound`;
  const [overrides, setOverrides] = useState(() => readSettings(settingsKey));
  const [today, setToday] = useState(() => dhakaDate());
  const [medications, setMedications] = useState([]);
  const reminders = schedulesFor(medications, overrides);
  const isCourseFinished = (id) => Boolean(reminders[id]?.course && reminders[id].course.end < today);
  const [alerts, setAlerts] = useState([]);
  const [soundReady, setSoundReady] = useState(false);
  const audio = useRef(null);

  const reviewedDuration = (documentId, name) =>
    overrides[reviewedCourseKey(documentId, name ?? '')]?.course?.days ?? '';

  const saveReviewedDurations = (documentId, items) => {
    const next = readSettings(settingsKey);
    const date = dhakaDate();
    for (const item of items) {
      const key = reviewedCourseKey(documentId, item.editedName);
      const previous = next[key]?.course;
      const course = item.durationDays === '' ? null
        : medicationCourse(previous?.start ?? date, Number(item.durationDays));
      next[key] = { course };
    }
    localStorage.setItem(settingsKey, JSON.stringify(next));
    setOverrides(next);
  };

  const removeMedicationReminder = (id) => {
    const next = readSettings(settingsKey);
    delete next[id];
    localStorage.setItem(settingsKey, JSON.stringify(next));
    setOverrides(next);
    setMedications((current) => current.filter((medicine) => medicine.id !== id));
    setAlerts((current) => current.filter((alert) => alert.id !== String(id)));
  };

  const toggleAlarm = async () => {
    if (audio.current) {
      const context = audio.current;
      audio.current = null;
      setSoundReady(false);
      await context.close().catch(() => {});
      return;
    }

    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    let context;
    try {
      context = new Audio();
      audio.current = context;
      const resumed = context.resume();
      if (window.Notification?.permission === 'default') {
        void window.Notification.requestPermission().catch(() => {});
      }
      await resumed;
      if (audio.current !== context) return;
      setSoundReady(context.state === 'running');
      playAlarm(context);
    } catch {
      if (audio.current === context) {
        audio.current = null;
        setSoundReady(false);
        await context?.close().catch(() => {});
      }
    }
  };

  useEffect(() => {
    let active = true;
    const refreshMedications = async () => {
      try {
        const response = await client.get('/api/medications');
        if (active && Array.isArray(response.data)) setMedications(response.data);
      } catch {
        // Keep the last schedule if the server is temporarily unavailable.
      }
    };
    refreshMedications();
    const timer = window.setInterval(refreshMedications, 60_000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [pathname]);

  useEffect(() => () => {
    const context = audio.current;
    audio.current = null;
    if (context) void context.close().catch(() => {});
  }, []);

  useEffect(() => {
    setAlerts((current) => current.filter((alert) => {
      const medicine = medications.find((item) => String(item.id) === alert.id);
      const course = medicine && courseFor(medicine, overrides);
      return !course || today <= course.end;
    }));
  }, [today, overrides, medications]);

  useEffect(() => {
    let active = true;
    const check = () => {
      const now = new Date();
      setToday(dhakaDate(now));
      const due = dueMedicationReminders(schedulesFor(medications, readSettings(settingsKey)), now);
      if (!due.length) return;

      const deliver = () => {
        if (!active) return;
        const recentItems = (key) => Object.fromEntries(
          Object.entries(readSettings(key)).filter(([, stamp]) => now.getTime() - stamp < 26 * 60 * 60 * 1000)
        );
        if (audio.current?.state === 'running') {
          const played = recentItems(soundKey);
          const unplayed = due.filter((alert) => !played[alert.key]);
          if (unplayed.length) {
            unplayed.forEach((alert) => { played[alert.key] = now.getTime(); });
            localStorage.setItem(soundKey, JSON.stringify(played));
            playAlarm(audio.current);
          }
        }
        const recent = recentItems(firedKey);
        const fresh = due.filter((alert) => !recent[alert.key]);
        if (!fresh.length) return;
        fresh.forEach((alert) => { recent[alert.key] = now.getTime(); });
        localStorage.setItem(firedKey, JSON.stringify(recent));
        setAlerts((current) => [...current, ...fresh]);
        if (window.Notification?.permission === 'granted') {
          try {
            new window.Notification(reminderTitle, {
              body: fresh.map((alert) => alert.name).join(' · '),
              tag: `curovia-medication-${fresh[0].key}`,
            });
          } catch {
            // Browser notifications can be unavailable even when permission was granted.
          }
        }
      };
      if (navigator.locks) void navigator.locks.request(firedKey, deliver);
      else deliver();
    };

    const refresh = (event) => {
      if (event.key === settingsKey || event.key === null) {
        setOverrides(readSettings(settingsKey));
        check();
      }
    };
    check();
    const timer = window.setInterval(check, 1000);
    window.addEventListener('storage', refresh);
    document.addEventListener('visibilitychange', check);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('storage', refresh);
      document.removeEventListener('visibilitychange', check);
    };
  }, [settingsKey, firedKey, soundKey, medications, reminderTitle]);

  return (
    <ReminderContext.Provider value={{
      isCourseFinished, reviewedDuration, saveReviewedDurations,
      removeMedicationReminder, syncMedications: setMedications,
      toggleAlarm, soundReady,
    }}>
      {children}
      {alerts.length > 0 && (
        <aside role="alert" className="fixed bottom-4 right-4 z-50 w-[min(24rem,calc(100%-2rem))] rounded-2xl border border-teal-200 bg-white p-4 text-slate-900 shadow-xl">
          <div className="flex items-center justify-between gap-3">
            <strong className="flex items-center gap-2"><BellRing size={18} className="text-teal-700" /> {reminderTitle}</strong>
            <button type="button" onClick={() => setAlerts([])} aria-label={t('রিমাইন্ডার বন্ধ করুন', 'Dismiss reminders')} className="rounded-lg p-2 hover:bg-slate-100"><X size={18} /></button>
          </div>
          <ul className="my-2 max-h-40 space-y-1 overflow-auto text-sm">
            {alerts.map((alert) => <li key={alert.key}>{alert.name} · {alert.time}</li>)}
          </ul>
          <Link to="/medications" onClick={() => setAlerts([])} className="text-sm font-semibold text-teal-700 underline">{t('ওষুধের তালিকা দেখুন', 'View medications')}</Link>
        </aside>
      )}
    </ReminderContext.Provider>
  );
}

export function MedicationReminderProvider({ children }) {
  const { user, isAuthenticated } = useAuth();
  const account = user?.id ?? user?.username;
  if (!isAuthenticated || account == null) return children;
  return <AccountReminders key={account} account={account}>{children}</AccountReminders>;
}

export const useMedicationReminders = () => useContext(ReminderContext);
