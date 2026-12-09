import { useDisplayPreferences } from '../context/DisplayPreferences';
import { displayPlanTitle } from '../displayLabels';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import {
  CheckSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  PlayCircle,
  RefreshCw,
  Building2,
  DollarSign,
  ArrowRight,
  Sparkles,
  Info,
  Calendar,
} from 'lucide-react';

export default function TaskTracking() {
  const { t } = useDisplayPreferences();
  const [activePlan, setActivePlan] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);
  const [blockModalTask, setBlockModalTask] = useState(null);
  const [blockReason, setBlockReason] = useState(t("ডায়াগনস্টিক মেশিন সাময়িক নষ্ট বা রিএজেন্ট সংকট", "Equipment temporarily unavailable or reagents out of stock"));
  const [replanNotice, setReplanNotice] = useState(null);

  useEffect(() => {
    fetchActivePlanAndTasks();
  }, []);

  const fetchActivePlanAndTasks = async () => {
    try {
      setLoading(true);
      const res = await client.get('/api/plans/active');
      if (res.success && res.data) {
        setActivePlan(res.data.plan);
        setTasks(res.data.tasks || []);
      }
    } catch (e) {
      console.error('Failed to load tasks', e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (taskId, newStatus, notes, triggerReplan = false) => {
    setUpdatingTaskId(taskId);
    try {
      const res = await client.patch(`/api/tasks/${taskId}/status`, {
        status: newStatus,
        notes: notes || undefined,
        triggerReplanIfBlocked: triggerReplan,
      });

      if (res.success) {
        if (newStatus === 'BLOCKED') {
          setReplanNotice({
            taskName: res.data.taskName,
            status: 'DYNAMIC_REPLAN_TRIGGERED',
            message: t("সম্পন্ন হওয়া আগের টেস্টগুলো অক্ষত রাখা হয়েছে। নতুন বিকল্প ভেরিফাইড সেন্টারে অবশিষ্ট টেস্ট স্বয়ংক্রিয়ভাবে রি-শিডিউল করা হয়েছে।", "Completed tests stayed in place. Remaining tests were moved to another verified center."),
          });
          await fetchActivePlanAndTasks();
        } else {
          setTasks((previous) => previous.map((task) =>
            task.id === taskId ? { ...task, status: res.data?.status ?? newStatus, completedAt: res.data?.completedAt } : task
          ));
        }
      }
    } catch (e) {
      alert(t("টাস্ক স্ট্যাটাস আপডেট করতে সমস্যা হয়েছে", "Could not update task status."));
    } finally {
      setUpdatingTaskId(null);
      setBlockModalTask(null);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">{t("সম্পন্ন হয়েছে", "Completed")}</span>;
      case 'IN_PROGRESS':
        return <span className="bg-teal-100 text-teal-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">{t("চলমান / ল্যাবে", "In progress")}</span>;
      case 'BLOCKED':
        return <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">{t("ব্লকড / বিকল্প প্রয়োজন", "Blocked")}</span>;
      case 'NEEDS_CONFIRMATION':
        return <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">{t("পুনর্নির্ধারিত (অনুমোদন দিন)", "Rescheduled (confirm to continue)")}</span>;
      default:
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2.5 py-0.5 rounded-full">{t("অপেক্ষমান", "Pending")}</span>;
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center space-y-2">
        <Sparkles className="w-8 h-8 animate-spin text-teal-600 mx-auto" />
        <p className="text-xs text-slate-500">{t("চলমান স্বাস্থ্যসেবা টাস্ক লোড হচ্ছে...", "Loading care tasks…")}</p>
      </div>
    );
  }

  if (!activePlan) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-xs">
        <CheckSquare className="w-12 h-12 text-teal-600 mx-auto mb-3" />
        <h3 className="font-bold text-slate-900 text-base">{t("কোনো সক্রিয় কেয়ার প্ল্যান নেই", "No active care plan")}</h3>
        <p className="text-xs text-slate-500 mt-1">{t("অনুগ্রহ করে প্রথমে প্রেসক্রিপশন আপলোড করে একটি কেয়ার প্ল্যান সক্রিয় করুন।", "Upload a prescription and activate a care plan first.")}</p>
        <Link
          to="/prescriptions/upload"
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold shadow hover:bg-teal-700"
        >
          <span>{t("প্রেসক্রিপশন আপলোড করুন", "Upload prescription")}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const completedCount = tasks.filter((t) => t.status === 'COMPLETED').length;
  const allCompleted = tasks.length > 0 && completedCount === tasks.length;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t("টেস্টের অগ্রগতি", "Test progress")}</h1>
          <p className="mt-1 text-sm text-slate-600">{displayPlanTitle(t, activePlan)}</p>
        </div>

        <Link
          to="/plans/history"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
        >
          <Clock className="w-4 h-4 text-teal-600" />
          <span>{t("প্ল্যানের ইতিহাস", "Plan history")}</span>
        </Link>
      </div>

      {/* Dynamic Re-plan Alert Banner */}
      {replanNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl flex items-start gap-3 text-xs text-emerald-950 animate-fade-in shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold text-sm block">{t("ডায়নামিক রি-প্ল্যানিং কার্যকর করা হয়েছে!", "Care plan rescheduled")}</span>
            <p className="mt-1">{replanNotice.message}</p>
            <div className="mt-2 flex items-center gap-2">
              <Link to="/plans/history" className="text-teal-800 font-bold underline">
                {t("ভার্সন পরিবর্তন ও খরচের তুলনা দেখুন →", "Compare versions and costs →")}
              </Link>
            </div>
          </div>
          <button
            onClick={() => setReplanNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* Progress Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-base">
            {completedCount}/{tasks.length}
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">{t("প্ল্যান বাস্তবায়ন অগ্রগতি", "Plan progress")}</h3>
            <p className="text-xs text-slate-500">
              {t("মোট বাজেট: ৳", "Total budget: ৳")}{Number(activePlan.totalEstimatedCost).toLocaleString(t("bn-BD", "en-BD"))}{" "}{t("• যাতায়াত সময় ~", "• Travel time ~")}{activePlan.estimatedTravelTimeMins}{" "}{t("মিনিট", "minutes")}
            </p>
          </div>
        </div>

        <div className="w-full sm:w-64">
          <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
            <span>{t("সার্বিক অগ্রগতি", "Overall progress")}</span>
            <span>{tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className="bg-teal-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${tasks.length > 0 ? (completedCount / tasks.length) * 100 : 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* Tasks Table / Pipeline */}
      {allCompleted && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          <p role="status" className="flex items-center gap-2">
            <CheckCircle2 size={17} aria-hidden="true" />
            {t('এই কেয়ার প্ল্যানের সব টেস্ট সম্পন্ন হয়েছে।', 'All tests in this care plan are complete.')}
          </p>
        </div>
      )}
      <div className="space-y-3">
        {tasks.map((task) => (
          <div
            key={task.id}
            className={`bg-white rounded-xl border px-3 py-3 sm:px-4 shadow-xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${
              task.status === 'COMPLETED'
                ? 'border-emerald-200 bg-emerald-50/20'
                : task.status === 'BLOCKED'
                ? 'border-red-200 bg-red-50/20'
                : task.status === 'NEEDS_CONFIRMATION'
                ? 'border-purple-300 bg-purple-50/20 ring-1 ring-purple-200'
                : 'border-slate-200 hover:border-teal-300'
            }`}
          >
            {/* Task Info */}
            <div className="flex items-start space-x-3.5">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 ${
                  task.status === 'COMPLETED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : task.status === 'IN_PROGRESS'
                    ? 'bg-teal-100 text-teal-800'
                    : task.status === 'BLOCKED'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {task.sequenceOrder}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h4 className="font-bold text-slate-900 text-sm">{task.taskName}</h4>
                  {getStatusBadge(task.status)}
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-800" title={t('আনুমানিক খরচ', 'Estimated cost')}>
                    {task.estimatedCost > 0 ? `${"৳"}${Number(task.estimatedCost).toLocaleString(t("bn-BD", "en-BD"))}` : t("ফ্রি", "Free")}
                  </span>
                  {task.requiresFasting && (
                    <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                      {t("খালি পেটে টেস্ট", "Fasting test")}
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-500 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {t("সেন্টার:", "Center:")}{" "}
                      <strong className="text-slate-700">{task.provider?.name || t("স্থানীয় ডায়াগনস্টিক সেন্টার", "Local diagnostic center")}</strong>
                      {task.provider?.area && !task.provider.name?.includes(task.provider.area) && ` (${task.provider.area})`}
                    </span>
                  </div>
                  {task.notes && !/^(?:Status updated:|স্ট্যাটাস পরিবর্তন:) (?:COMPLETED|IN_PROGRESS|BLOCKED|PENDING|NEEDS_CONFIRMATION)$/.test(task.notes) && (
                    <p className="text-[11px] text-teal-800 bg-slate-50 p-1.5 rounded-md border border-slate-100 mt-1">
                      {task.notes}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Task actions */}
            <div className="flex flex-wrap items-center lg:justify-end gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">

              {/* Action Buttons based on status */}
              <div className="flex flex-wrap items-center gap-1.5">
                {task.status !== 'COMPLETED' && (
                  <>
                    {task.status !== 'IN_PROGRESS' && (
                      <button
                        onClick={() => handleUpdateStatus(task.id, 'IN_PROGRESS')}
                        disabled={updatingTaskId === task.id}
                        className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1"
                        title={t("স্যাম্পল দেওয়া হয়েছে / চলমান", "Sample collected / in progress")}
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        <span>{t("চলমান", "In progress")}</span>
                      </button>
                    )}

                    <button
                      onClick={() => handleUpdateStatus(task.id, 'COMPLETED')}
                      disabled={updatingTaskId === task.id}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors flex items-center gap-1"
                      title={t("টেস্ট সম্পন্ন মার্ক করুন", "Mark test complete")}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t("সম্পন্ন", "Completed")}</span>
                    </button>

                    {/* Simulate Block Button for Dynamic Re-planning */}
                    <button
                      onClick={() => setBlockModalTask(task)}
                      disabled={updatingTaskId === task.id}
                      className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1"
                      title={t("মেশিন বিকল বা সেবা বন্ধ সিমুলেশন", "Simulate unavailable equipment or service")}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{t("ব্লক সিমুলেশন", "Simulate disruption")}</span>
                    </button>
                  </>
                )}

                {task.status === 'COMPLETED' && (
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-1 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{t("লক করা", "Locked")}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Block & Re-plan Simulation Modal */}
      {allCompleted && (
        <div className="flex justify-end">
          <Link to="/dashboard" className="rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white hover:bg-teal-800">
            {t('ড্যাশবোর্ডে ফিরুন', 'Back to dashboard')}
          </Link>
        </div>
      )}

      {blockModalTask && (
        <div className="care-dialog-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div role="dialog" aria-modal="true" aria-labelledby="TaskTracking-dialog-title" className="care-dialog-panel bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center gap-2 text-red-700 pb-2 border-b border-slate-100">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <h3 id="TaskTracking-dialog-title" className="font-bold text-base">{t("সেবা বন্ধের তথ্য", "Service interruption details")}</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              {t("কারণ জানালে সিস্টেম বিকল্প সেন্টার খুঁজবে।", "Enter a reason to find an alternative center.")}
            </p>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <span className="font-bold text-slate-800 block">{t("ব্লক করার টেস্ট:", "Test to block:")}</span>
              <span className="text-teal-700 font-semibold">{blockModalTask.taskName}</span>
              <span className="text-slate-500 block mt-0.5">{t("বর্তমান সেন্টার:", "Current center:")}{" "}{blockModalTask.provider?.name}</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t("সেবা বন্ধের কারণ:", "Reason for disruption:")}
              </label>
              <input
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2">
              <button
                type="button"
                onClick={() => setBlockModalTask(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
              >
                {t("বাতিল", "Cancel")}
              </button>
              <button
                type="button"
                onClick={() => handleUpdateStatus(blockModalTask.id, 'BLOCKED', blockReason, true)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t("ব্লক মার্ক করুন ও রি-প্ল্যান করুন", "Block and reschedule")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
