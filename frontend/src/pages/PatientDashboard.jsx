import { displayLabel, displayPlanReason, displayPlanTitle } from '../displayLabels';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMedicationReminders } from '../context/MedicationReminderContext';
import client from '../api/client';
import {
  Upload,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Pill,
  Check,
  Sunrise,
  Sun,
  Moon,
} from 'lucide-react';

export default function PatientDashboard() {
  const { t } = useDisplayPreferences();
  const { user } = useAuth();
  const [activePlan, setActivePlan] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allMedications, setMedications] = useState([]);
  const reminderSettings = useMedicationReminders();
  const medications = allMedications.filter((medicine) => !reminderSettings?.isCourseFinished(medicine.id));
  const [loading, setLoading] = useState(true);
  const [togglingMedId, setTogglingMedId] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [plan, medications] = await Promise.allSettled([
        client.get('/api/plans/active'),
        client.get('/api/medications'),
      ]);
      if (plan.status === 'fulfilled' && plan.value.success && plan.value.data) {
        setActivePlan(plan.value.data.plan);
        setTasks((plan.value.data.tasks || []).filter((task) => task.service?.id));
      }

      if (medications.status === 'fulfilled' && medications.value.success && medications.value.data) {
        setMedications(medications.value.data);
      }
    } catch (e) {
      console.error('Failed to load dashboard data', e);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTaken = async (id, currentStatus) => {
    setTogglingMedId(id);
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
      console.error('Failed to update medication status', e);
    } finally {
      setTogglingMedId(null);
    }
  };

  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;
  const inProgressCount = tasks.filter((t) => t.status === 'IN_PROGRESS').length;
  const pendingCount = tasks.filter((t) => t.status === 'PENDING').length;
  const blockedCount = tasks.filter((t) => t.status === 'BLOCKED').length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const takenMedsCount = medications.filter((m) => m.isTakenToday).length;

  const getSlotPill = (timeSlot, mealRelation) => {
    const slot = (timeSlot || '').toUpperCase();
    const rel = (mealRelation || '').toUpperCase();
    if (slot.includes('MORNING')) {
      if (rel.includes('BEFORE') || rel.includes('EMPTY') || slot.includes('BEFORE')) {
        return { text: t("সকালে খালি পেটে", "Morning, on an empty stomach"), color: 'bg-amber-50 text-amber-800 border-amber-200' };
      }
      return { text: t("সকালে নাস্তার পর", "After breakfast"), color: 'bg-orange-50 text-orange-800 border-orange-200' };
    } else if (slot.includes('AFTERNOON') || slot.includes('NOON')) {
      return { text: t("দুপুরে খাবারের পর", "After lunch"), color: 'bg-blue-50 text-blue-800 border-blue-200' };
    } else if (slot.includes('NIGHT') || slot.includes('EVENING') || slot.includes('DINNER')) {
      if (rel.includes('BEFORE') || slot.includes('BEFORE')) {
        return { text: t("রাতে খাবারের আগে", "Before dinner"), color: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
      }
      return { text: t("রাতে খাবারের পর", "After dinner"), color: 'bg-purple-50 text-purple-800 border-purple-200' };
    } else if (slot.includes('BEDTIME')) {
      return { text: t("ঘুমানোর আগে", "Before bed"), color: 'bg-slate-100 text-slate-800 border-slate-200' };
    }
    return { text: t("প্রেসক্রিপশন অনুযায়ী", "As prescribed"), color: 'bg-teal-50 text-teal-800 border-teal-200' };
  };

  return (
    <div className="space-y-6">
      {/* Green Hero Banner */}
      <div className="care-feature-panel rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          {/* Heading */}
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {t("স্বাগতম,", "Welcome,")}{" "}{user?.fullName || t("রহিম আহমেদ", "Patient")}
          </h1>

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/prescriptions/upload"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-[#05573e] rounded-xl text-xs font-bold shadow-sm hover:bg-emerald-50 transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>{t("প্রেসক্রিপশন আপলোড", "Upload prescription")}</span>
            </Link>
            {tasks.length > 0 && (
              <Link
                to="/tasks"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#033f2c] hover:bg-[#023122] text-white rounded-xl text-xs font-medium border border-emerald-600/40 transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                <span>{t("টেস্ট (", "Tests (")}{tasks.length})</span>
              </Link>
            )}
            <Link
              to="/medications"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-teal-500/30 hover:bg-teal-500/40 text-white rounded-xl text-xs font-semibold border border-teal-300/40 transition-colors"
            >
              <Pill className="w-4 h-4 text-teal-200" />
              <span>{t("ওষুধ (", "Medicines (")}{takenMedsCount}/{medications.length})</span>
            </Link>
          </div>
        </div>
      </div>

      {tasks.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* COMPLETED */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">{t("সম্পন্ন টেস্ট", "Completed tests")}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#059669]">{completedCount}</span>
              <span className="text-xs text-slate-400">/ {tasks.length}{" "}{t("টি", "total")}</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1 mt-4 overflow-hidden">
              <div className="bg-[#059669] h-1 rounded-full" style={{ width: `${progressPercent}%` }}></div>
            </div>
          </div>

          {/* IN PROGRESS */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">{t("ল্যাবে চলমান", "In progress")}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#0d9488]">{inProgressCount}</span>
              <span className="text-xs text-slate-400">{t("টি স্যাম্পল", "samples")}</span>
            </div>
            <span className="text-xs font-semibold text-[#0d9488] block mt-3">
              {t("পরীক্ষা চলছে", "Testing in progress")}
            </span>
          </div>

          {/* PENDING */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">{t("অপেক্ষমান", "Pending")}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-[#d97706]">{pendingCount}</span>
              <span className="text-xs text-slate-400">{t("টি টেস্ট", "tests")}</span>
            </div>
            <span className="text-xs font-semibold text-[#d97706] block mt-3">
              {t("শিডিউল অনুযায়ী", "On schedule")}
            </span>
          </div>

          {/* BLOCKED / RE-PLANNED */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">{t("ব্লকড / রি-প্ল্যানড", "Blocked or rescheduled")}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className={`text-2xl font-extrabold ${blockedCount > 0 ? 'text-red-600' : 'text-slate-400'}`}>
                {blockedCount}
              </span>
              <span className="text-xs text-slate-400">{t("টি ঘটনা", "events")}</span>
            </div>
            <span className="text-xs font-semibold text-slate-500 block mt-3">
              {blockedCount > 0 ? t("বিকল্প সেন্টারে সক্রিয়", "Switched to a different center") : t("স্বাভাবিক প্রবাহ", "On track")}
            </span>
          </div>
        </div>
      )}

      {/* Today's Prescribed Medication Tracker Card */}
      {medications.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <Pill className="w-4 h-4" />
                </span>
                <h3 className="font-extrabold text-slate-900 text-base">{t("আজকের ওষুধ", "Today’s medications")}</h3>
                <span className="text-[11px] bg-teal-50 text-teal-800 border border-teal-200 px-2.5 py-0.5 rounded-full font-bold">
                  {t("আজকের গ্রহণ:", "Taken today:")}{" "}{takenMedsCount}/{medications.length}
                </span>
              </div>
            </div>
            <Link
              to="/medications"
              className="text-xs text-[#0d9488] font-bold hover:underline flex items-center gap-1 self-start sm:self-auto"
            >
              <span>{t("ওষুধের তালিকা", "Medications")}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Horizontal / Grid sequence of daily medicines */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-4">
            {medications.map((med, idx) => {
              const pillInfo = getSlotPill(med.timeSlot, med.mealRelation);
              const isTaken = Boolean(med.isTakenToday);

              return (
                <div
                  key={med.id}
                  data-confirmed={isTaken}
                  className="medication-state-card min-w-0 p-4 rounded-2xl border transition-colors flex flex-col justify-between"
                >
                  <div>
                    {/* Serial order + Time slot pill */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <span className="medication-state-order text-xs font-semibold px-2 py-0.5 rounded-md">
                        {t('ক্রমিক', 'Order')} {med.sequenceOrder || idx + 1}
                      </span>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${pillInfo.color}`}>
                        {pillInfo.text}
                      </span>
                    </div>

                    <h4 className="break-words font-bold text-slate-900 text-base">{med.medicineName}</h4>
                    <p className="break-words text-sm text-slate-700 mt-1 font-medium">
                      {t('ডোজ', 'Dose')}: {med.frequency || t('উল্লেখ নেই', 'Not specified')} {med.dosage ? `(${med.dosage})` : ''}
                    </p>
                    {med.instructions && (
                      <p className="break-words text-sm text-slate-600 mt-1 leading-relaxed">
                        {med.instructions}
                      </p>
                    )}
                  </div>

                  {/* Toggle button */}
                  <div className="mt-3 pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2">
                    <span className="medication-state-status text-xs font-semibold">
                      {isTaken ? t('✓ খাওয়া হয়েছে', '✓ Taken') : t('বাকি রয়েছে', 'Pending')}
                    </span>
                    <button
                      type="button"
                      disabled={togglingMedId === med.id}
                      onClick={() => handleToggleTaken(med.id, isTaken)}
                      className="medication-state-action px-3 py-1.5 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 disabled:opacity-60"
                    >
                      {isTaken ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{t('খাওয়া সম্পন্ন', 'Taken')}</span>
                        </>
                      ) : (
                        <span>{t('ঔষধ খেয়েছি', 'Mark as taken')}</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activePlan && tasks.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold uppercase tracking-wider bg-teal-50 text-teal-700 px-2.5 py-0.5 rounded-full border border-teal-200">
                  {t("সক্রিয় কেয়ার প্ল্যান", "Active care plan")}
                </span>
                <span className="text-xs text-slate-400 font-medium">{t("স্ট্যাটাস:", "Status:")}{" "}{displayLabel(t, activePlan.status)}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">{displayPlanTitle(t, activePlan)}</h3>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-500 block">{t("মোট আনুমানিক খরচ", "Estimated total")}</span>
              <span className="text-xl font-black text-teal-700">৳{Number(activePlan.totalEstimatedCost).toLocaleString(t("bn-BD", "en-BD"), { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
          {/* Recommendation Note */}
          <div className="mt-4 p-4 bg-teal-50/70 border border-teal-200 rounded-2xl text-xs text-teal-900 leading-relaxed">
            <div className="font-bold flex items-center gap-1.5 mb-1 text-teal-800">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t("কেন এই প্ল্যানটি সুপারিশ করা হয়েছিল:", "Why this plan was recommended:")}</span>
            </div>
            {displayPlanReason(t, activePlan.recommendationReason)}
          </div>
          {/* Tasks List within Plan */}
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">{t("নির্ধারিত টেস্ট", "Scheduled tests")}</h4>
              <Link to="/tasks" className="text-xs text-teal-700 font-bold hover:underline">
                {t("পূর্ণাঙ্গ টাস্ক বোর্ড দেখুন →", "View task board →")}
              </Link>
            </div>
            <div className="space-y-2.5">
              {tasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  className="p-3.5 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200/80 flex items-center justify-between transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                        task.status === 'COMPLETED'
                          ? 'bg-emerald-100 text-emerald-700'
                          : task.status === 'IN_PROGRESS'
                          ? 'bg-teal-100 text-teal-700'
                          : task.status === 'BLOCKED'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {task.sequenceOrder}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-800 text-xs block">{task.taskName}</span>
                      <span className="text-[11px] text-slate-500">
                        {displayLabel(t, task.scheduledTime) || t("সকাল", "Morning")} • {task.requiresFasting ? t("খালি পেটে টেস্ট", "Fasting test") : t("সাধারণ টেস্ট", "Standard test")}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-slate-800 text-xs block">৳{task.estimatedCost}</span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        task.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : task.status === 'IN_PROGRESS'
                          ? 'bg-teal-50 text-teal-700'
                          : task.status === 'BLOCKED'
                          ? 'bg-red-50 text-red-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {task.status === 'COMPLETED' ? t("সম্পন্ন", "Completed") : task.status === 'IN_PROGRESS' ? t("চলমান", "In progress") : task.status === 'BLOCKED' ? t("ব্লকড", "Blocked") : t("অপেক্ষমান", "Pending")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
