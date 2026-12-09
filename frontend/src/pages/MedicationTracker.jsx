import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import client from '../api/client';
import { ReminderSettings } from '../components/MedicationReminderControls';
import { useMedicationReminders } from '../context/MedicationReminderContext';
import {
  Pill,
  CheckCircle2,
  Clock,
  Calendar,
  AlertCircle,
  Plus,
  Trash2,
  ArrowRight,
  Sun,
  Sunrise,
  Moon,
  Coffee,
  Check,
} from 'lucide-react';

export default function MedicationTracker() {
  const { t } = useDisplayPreferences();
  const reminderSettings = useMedicationReminders();
  const [medications, setMedications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchParams] = useSearchParams();
  const documentId = searchParams.get('docId');
  const [testDestination, setTestDestination] = useState(null);

  useEffect(() => {
    let active = true;
    setTestDestination(null);

    async function loadTestDestination() {
      try {
        if (!documentId) {
          const response = await client.get('/api/plans/latest-test-prescription');
          if (active && response.data) setTestDestination(response.data);
          return;
        }

        const response = await client.get(`/api/prescriptions/${encodeURIComponent(documentId)}/instructions`);
        const hasConfirmedTest = Array.isArray(response.data) && response.data.some((item) =>
          item.itemType === 'DIAGNOSTIC_TEST' && ['CONFIRMED', 'EDITED'].includes(item.confirmationStatus)
        );
        if (active && hasConfirmedTest) setTestDestination(documentId);
      } catch {
        // Keep the dashboard available if the test lookup fails.
      }
    }

    loadTestDestination();
    return () => { active = false; };
  }, [documentId]);
  const [newMed, setNewMed] = useState({
    medicineName: '',
    genericName: '',
    dosage: '',
    frequency: '',
    mealRelation: '',
    timeSlot: '',
    instructions: '',
  });

  useEffect(() => {
    fetchMedications();
  }, []);

  const fetchMedications = async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const res = await client.get('/api/medications');
      if (res.success && res.data) {
        setMedications(res.data);
        reminderSettings?.syncMedications(res.data);
      }
    } catch (e) {
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTaken = async (id, currentStatus) => {
    setUpdatingId(id);
    try {
      const res = await client.patch(`/api/medications/${id}/toggle`, {
        isTakenToday: !currentStatus,
      });
      if (res.success) {
        setMedications((prev) =>
          prev.map((m) => (m.id === id ? res.data : m))
        );
      }
    } catch (e) {
      alert(t("স্ট্যাটাস আপডেট করতে ব্যর্থ হয়েছে: ", "Could not update the status:"));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleAddMedication = async (e) => {
    e.preventDefault();
    try {
      const res = await client.post('/api/medications', newMed);
      if (res.success) {
        setShowAddModal(false);
        setNewMed({
          medicineName: '',
          genericName: '',
          dosage: '',
          frequency: '',
          mealRelation: '',
          timeSlot: '',
          instructions: '',
        });
        await fetchMedications();
      }
    } catch (e) {
      alert(t("ঔষধ যোগ করতে ব্যর্থ হয়েছে: ", "Could not add the medicine:"));
    }
  };

  const handleDeleteMedication = async (id) => {
    if (!window.confirm(t("আপনি কি এই ঔষধটি শিডিউল থেকে মুছে ফেলতে চান?", "Remove this medicine from the schedule?"))) return;
    try {
      const res = await client.delete(`/api/medications/${id}`);
      if (res.success) {
        reminderSettings?.removeMedicationReminder(id);
        setMedications((prev) => prev.filter((m) => m.id !== id));
      }
    } catch (e) {
      alert(t("মুছে ফেলতে সমস্যা হয়েছে: ", "Could not remove the medicine:"));
    }
  };

  const currentMedications = medications.filter((m) => !reminderSettings?.isCourseFinished(m.id));
  const takenCount = currentMedications.filter((m) => m.isTakenToday).length;
  const totalCount = currentMedications.length;
  const allDosesTaken = totalCount > 0 && takenCount === totalCount;
  const progressPercent = totalCount > 0 ? Math.round((takenCount / totalCount) * 100) : 0;

  const getSlotDetails = (timeSlot, mealRelation) => {
    const slot = (timeSlot || '').toUpperCase();
    const rel = (mealRelation || '').toUpperCase();

    if (slot.includes('MORNING')) {
      if (rel.includes('BEFORE') || rel.includes('EMPTY') || slot.includes('BEFORE')) {
        return {
          label: t("সকাল • নাস্তার আগে", "Morning · Before breakfast"),
          badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
          icon: Sunrise,
          orderHint: t("প্রেসক্রিপশন অনুযায়ী", "As prescribed"),
        };
      }
      return {
        label: t("সকাল • নাস্তার পর", "Morning · After breakfast"),
        badgeColor: 'bg-orange-50 text-orange-800 border-orange-200',
        icon: Sun,
        orderHint: t("প্রেসক্রিপশন অনুযায়ী", "As prescribed"),
      };
    } else if (slot.includes('AFTERNOON') || slot.includes('NOON')) {
      return {
        label: t("দুপুর • দুপুরের খাবারের পর", "Afternoon · After lunch"),
        badgeColor: 'bg-blue-50 text-blue-800 border-blue-200',
        icon: Coffee,
        orderHint: t("দুপুরের খাবার গ্রহণের পর", "After lunch"),
      };
    } else if (slot.includes('NIGHT') || slot.includes('EVENING') || slot.includes('DINNER')) {
      if (rel.includes('BEFORE') || slot.includes('BEFORE')) {
        return {
          label: t("রাত • রাতের খাবারের আগে", "Evening · Before dinner"),
          badgeColor: 'bg-indigo-50 text-indigo-800 border-indigo-200',
          icon: Moon,
          orderHint: t("প্রেসক্রিপশন অনুযায়ী", "As prescribed"),
        };
      }
      return {
        label: t("রাত • রাতের খাবারের পর", "Evening · After dinner"),
        badgeColor: 'bg-purple-50 text-purple-800 border-purple-200',
        icon: Moon,
        orderHint: t("রাতের খাবারের পর", "After dinner"),
      };
    } else if (slot.includes('BEDTIME')) {
      return {
        label: t("রাত • ঘুমানোর আগে", "Night · Before bed"),
        badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
        icon: Moon,
        orderHint: t("প্রেসক্রিপশন অনুযায়ী", "As prescribed"),
      };
    }
    return {
      label: t("প্রেসক্রিপশন অনুযায়ী", "As prescribed"),
      badgeColor: 'bg-teal-50 text-teal-800 border-teal-200',
      icon: Clock,
      orderHint: t("প্রেসক্রিপশন অনুযায়ী", "As prescribed"),
    };
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="care-feature-panel inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-3 py-2 text-white">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
            {t("ওষুধের তালিকা", "Medications")}
          </h1>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-emerald-50 text-[#065f46] font-bold text-xs rounded-lg shadow-xs transition-colors flex-shrink-0"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t("ওষুধ যোগ করুন", "Add medication")}</span>
        </button>
      </div>

      <div className="ml-auto">
        <ReminderSettings />
      </div>
      </div>

      {/* Progress & Summary Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center font-black text-lg">
            {takenCount}/{totalCount}
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">{t("আজকের অগ্রগতি", "Today’s progress")}</h3>
            {!allDosesTaken && <p className="text-xs text-slate-500">
              {`${totalCount - takenCount}${t(" টি ঔষধের ডোজ আজ এখনো গ্রহণ করা বাকি রয়েছে।", " doses remaining today.")}`}
            </p>}
          </div>
        </div>

        <div className="w-full sm:w-64 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold text-slate-700">
            <span>{t("সম্পন্ন হয়েছে", "Completed")}</span>
            <span className="text-teal-700">{progressPercent}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-[#0d9488] h-2 rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Chronological Medication Cards List */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
            <Clock className="w-3.5 h-3.5 text-teal-600" />
            <span>{t("দৈনিক তালিকা", "Daily schedule")}</span>
          </h2>
          <span className="text-xs text-slate-400 font-medium">{t("আজকের তারিখ:", "Today’s date:")}{" "}{new Date().toLocaleDateString(t("bn-BD", "en-BD"))}</span>
        </div>

        {loadFailed ? (
          <div role="alert" className="rounded-xl border p-4">
            {t('ওষুধের তালিকা লোড করা যায়নি।', 'Could not load medications.')}
            <button type="button" className="ml-3 underline" onClick={fetchMedications}>
              {t('আবার চেষ্টা করুন', 'Retry')}
            </button>
          </div>
        ) : loading ? (
          <p role="status">{t('ওষুধের তালিকা লোড হচ্ছে…', 'Loading medications…')}</p>
        ) : medications.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-xs">
            <Pill className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="font-bold text-slate-800 text-sm">{t("কোনো প্রেসক্রাইবড ঔষধ পাওয়া যায়নি", "No medications yet")}</h4>
            <p className="text-xs text-slate-500 mt-1">{t("প্রেসক্রিপশন আপলোড করুন অথবা নিজে নতুন ঔষধ যোগ করুন।", "Upload a prescription or add a medicine manually.")}</p>
          </div>
        ) : (
          medications.map((med, idx) => {
            const slotInfo = getSlotDetails(med.timeSlot, med.mealRelation);
            const SlotIcon = slotInfo.icon;
            const isTaken = Boolean(med.isTakenToday);

            return (
              <div
                key={med.id}
                data-confirmed={isTaken}
                className="medication-state-card rounded-2xl border transition-colors p-5 shadow-xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  {/* Left: Sequence Number & Details */}
                  <div className="flex items-start space-x-3.5">
                    {/* Serial Order Pill */}
                    <div
                      className="medication-state-order w-9 h-9 rounded-xl flex flex-col items-center justify-center flex-shrink-0 font-bold text-xs"
                      title={`${t("ক্রমিক নং ", "No. ")}${med.sequenceOrder}`}
                    >
                      <span className="text-[9px] uppercase tracking-tighter opacity-80">{t("ক্রমিক", "Order")}</span>
                      <span className="text-sm font-black leading-none">{med.sequenceOrder || idx + 1}</span>
                    </div>

                    <div>
                      {/* Slot Header Badge */}
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${slotInfo.badgeColor}`}
                        >
                          <SlotIcon className="w-3 h-3" />
                          <span>{slotInfo.label}</span>
                        </span>

                        <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          {t("ডোজ:", "Dose:")}{" "}{med.frequency || t("উল্লেখ নেই", "Unspecified")}
                        </span>

                        {med.dosage && (
                          <span className="text-[11px] font-semibold bg-teal-50 text-teal-800 px-2 py-0.5 rounded border border-teal-100">
                            {t("পাওয়ার:", "Strength:")}{" "}{med.dosage}
                          </span>
                        )}
                      </div>

                      {/* Medicine Name & Generic */}
                      <div className="flex items-baseline gap-2">
                        <h4 className="font-extrabold text-slate-900 text-base">{med.medicineName}</h4>
                        {med.genericName && (
                          <span className="text-xs text-slate-500 font-medium">({med.genericName})</span>
                        )}
                      </div>

                      {/* Doctor Instructions & Chronology Note */}
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {med.instructions || slotInfo.orderHint}
                      </p>

                      {/* Taken Timestamp if already confirmed */}
                      {isTaken && (
                        <div className="mt-2 text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{t("আজকের ডোজ গ্রহণ করা হয়েছে", "Today’s dose was marked as taken")}</span>
                          {med.takenAt && (
                            <span className="text-slate-400">
                              {t("(সময়:", "(Time:")}{" "}{new Date(med.takenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Interactive Confirmation Toggle Button */}
                  <div className="flex items-center space-x-2 sm:self-center self-end">
                    {reminderSettings?.isCourseFinished(med.id) ? (
                      <span className="text-sm font-semibold text-slate-700">{t('মেয়াদ শেষ', 'Course ended')}</span>
                    ) : <button
                      type="button"
                      disabled={updatingId === med.id}
                      onClick={() => handleToggleTaken(med.id, isTaken)}
                      aria-pressed={isTaken}
                      className="medication-state-action px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors shadow-xs disabled:opacity-60"
                    >
                      {isTaken ? (
                        <>
                          <Check className="w-4 h-4 text-white" />
                          <span>{t("খাওয়া হয়েছে", "Taken")}</span>
                        </>
                      ) : (
                        <>
                          <div className="w-4 h-4 rounded-full border-2 border-white/80" />
                          <span>{t("খেয়েছি", "Mark as taken")}</span>
                        </>
                      )}
                    </button>}

                    <button
                      type="button"
                      onClick={() => handleDeleteMedication(med.id)}
                      title={t("মুছে ফেলুন", "Remove")}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Medication Modal */}
      <div className="flex justify-end">
        <Link to={testDestination ? `/preferences?docId=${encodeURIComponent(testDestination)}` : '/dashboard'} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800">
          {testDestination ? t('টেস্ট প্ল্যানে যান', 'Continue to test plan') : t('ড্যাশবোর্ডে যান', 'Continue to dashboard')}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {showAddModal && (
        <div className="care-dialog-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div role="dialog" aria-modal="true" aria-labelledby="MedicationTracker-dialog-title" className="care-dialog-panel bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 id="MedicationTracker-dialog-title" className="font-extrabold text-slate-900 text-base flex items-center gap-2">
                <Pill className="w-4 h-4 text-teal-600" />
                <span>{t("নতুন ঔষধ যুক্ত করুন", "Add medication")}</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddMedication} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">{t("ঔষধের নাম (ট্যাবলেট/ক্যাপসুল)*", "Medicine name*")}</label>
                <input
                  type="text"
                  required
                  placeholder={t("যেমন: Cap. Seclo 20mg বা Tab. Napa 500mg", "e.g. Cap. Seclo 20mg or Tab. Napa 500mg")}
                  value={newMed.medicineName}
                  onChange={(e) => setNewMed({ ...newMed, medicineName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("জেনেরিক নাম (ঐচ্ছিক)", "Generic name (optional)")}</label>
                  <input
                    type="text"
                    placeholder={t("যেমন: Omeprazole", "e.g. Omeprazole")}
                    value={newMed.genericName}
                    onChange={(e) => setNewMed({ ...newMed, genericName: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("পাওয়ার/মাত্রা", "Strength")}</label>
                  <input
                    type="text"
                    placeholder={t("যেমন: 20mg, 500mg", "e.g. 20mg, 500mg")}
                    value={newMed.dosage}
                    onChange={(e) => setNewMed({ ...newMed, dosage: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("খাওয়ার সময় (Slot)*", "Time slot*")}</label>
                  <select
                    required
                    value={newMed.timeSlot}
                    onChange={(e) => setNewMed({ ...newMed, timeSlot: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="">{t("সময় নির্বাচন করুন", "Choose a time")}</option>
                    <option value="MORNING_BEFORE_MEAL">{t("সকালে খালি পেটে (নাস্তার আগে)", "Morning (before breakfast)")}</option>
                    <option value="MORNING_AFTER_MEAL">{t("সকালে নাস্তার পর", "Morning (after breakfast)")}</option>
                    <option value="AFTERNOON">{t("দুপুরে খাবারের পর", "Afternoon (after lunch)")}</option>
                    <option value="NIGHT_BEFORE_MEAL">{t("রাতে খাবারের আগে", "Night (before dinner)")}</option>
                    <option value="NIGHT_AFTER_MEAL">{t("রাতে খাবারের পর", "Night (after dinner)")}</option>
                    <option value="BEDTIME">{t("রাতে ঘুমানোর আগে", "Bedtime")}</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("খাবার সম্পর্কিত নিয়ম*", "Meal timing*")}</label>
                  <select
                    value={newMed.mealRelation}
                    onChange={(e) => setNewMed({ ...newMed, mealRelation: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  >
                    <option value="">{t("প্রযোজ্য হলে নির্বাচন করুন", "Select if applicable")}</option>
                    <option value="BEFORE_MEAL">{t("খাবারের আগে (Before Meal)", "Before a meal")}</option>
                    <option value="AFTER_MEAL">{t("খাবারের পর (After Meal)", "After a meal")}</option>
                    <option value="EMPTY_STOMACH">{t("খালি পেটে (Empty Stomach)", "On an empty stomach")}</option>
                    <option value="WITH_MEAL">{t("খাবারের সাথে (With Meal)", "With a meal")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{t("খাওয়ার নিয়ম/ডোজ (Frequency)", "Dose and schedule")}</label>
                <input
                  type="text"
                  placeholder={t("যেমন: 1+0+1 (সকালে ১টি ও রাতে ১টি)", "e.g. 1+0+1")}
                  value={newMed.frequency}
                  onChange={(e) => setNewMed({ ...newMed, frequency: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">{t("চিকিৎসকের বিশেষ নির্দেশনা (যদি থাকে)", "Doctor’s instructions (optional)")}</label>
                <input
                  type="text"
                  placeholder={t("যেমন: খাবারের ২০ মিনিট আগে খাবেন", "e.g. 20 minutes before a meal")}
                  value={newMed.instructions}
                  onChange={(e) => setNewMed({ ...newMed, instructions: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl"
                >
                  {t("বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold rounded-xl shadow-xs"
                >
                  {t("শিডিউলে যুক্ত করুন", "Add to schedule")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
