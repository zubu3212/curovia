import { useDisplayPreferences } from '../context/DisplayPreferences';
import React from 'react';
import { Bell, BellOff } from 'lucide-react';
import { useMedicationReminders } from '../context/MedicationReminderContext';

export function ReminderSettings() {
  const { t } = useDisplayPreferences();
  const settings = useMedicationReminders();
  if (!settings) return null;
  const { toggleAlarm, soundReady } = settings;
  const AlarmIcon = soundReady ? Bell : BellOff;
  return (
    <button
      type="button"
      onClick={toggleAlarm}
      aria-pressed={soundReady}
      aria-label={t('রিমাইন্ডারের অ্যালার্ম', 'Reminder alarm')}
      className="flex flex-col items-center gap-1 text-[11px] font-semibold text-teal-900"
    >
      <span className={`grid h-9 w-9 place-items-center rounded-lg border ${soundReady ? 'border-teal-500 bg-teal-700 text-white' : 'border-teal-200 bg-teal-50'}`}>
        <AlarmIcon size={17} aria-hidden="true" />
      </span>
      {t('রিমাইন্ডার', 'Reminders')}
    </button>
  );
}

