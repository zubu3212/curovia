import { displayLabel, displayPlanReason, displayPlanTitle } from '../displayLabels';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import client from '../api/client';
import PrescriptionMedicineList from '../components/PrescriptionMedicineList';
import {
  CalendarCheck,
  CheckCircle2,
  DollarSign,
  MapPin,
  Sparkles,
  Award,
  ArrowRight,
  Info,
  Building2,
  HelpCircle,
} from 'lucide-react';

export default function CarePlanDashboard() {
  const { t } = useDisplayPreferences();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const docId = searchParams.get('docId');

  const [options, setOptions] = useState([]);
  const [selectedPlanIndex, setSelectedPlanIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState('');
  const [needsTest, setNeedsTest] = useState(false);
  const [showExplainModal, setShowExplainModal] = useState(false);

  useEffect(() => {
    fetchPlanOptions();
  }, [docId]);

  const fetchPlanOptions = async () => {
    setLoading(true);
    setError('');
    setNeedsTest(false);
    setOptions([]);
    setSelectedPlanIndex(0);

    let savedConstraints = {
      maxBudget: 5000,
      preferredArea: 'Dhanmondi',
      transportMode: 'RICKSHAW',
      maxTravelTimeMins: 45,
      availableTimeWindow: 'Morning (08:00 - 12:00)',
    };

    try {
      const stored = sessionStorage.getItem('curovia_pending_constraints');
      if (stored) savedConstraints = JSON.parse(stored);
    } catch (e) {}

    try {
      if (!docId) {
        const response = await client.get('/api/plans/latest-test-prescription');
        if (response.data) {
          navigate(`/plans?docId=${response.data}`, { replace: true });
        } else {
          setNeedsTest(true);
        }
        return;
      }
      const res = await client.post('/api/plans/generate', {
        prescriptionId: Number(docId),
        constraints: savedConstraints,
      });

      if (res.success && res.data && res.data.length > 0) {
        setOptions(res.data);
      } else {
        setError('no-options');
      }
    } catch (err) {
      if (/^No confirmed (diagnostic tests|instructions)/.test(err.message ?? '')) {
        setNeedsTest(true);
      } else {
        setError(err.message?.startsWith('Diagnostic test not found in the catalog') ? 'catalog' : 'load');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleActivatePlan = async () => {
    if (!options[selectedPlanIndex]) return;
    setActivating(true);

    let savedConstraints = {
      maxBudget: 5000,
      preferredArea: 'Dhanmondi',
      transportMode: 'RICKSHAW',
      maxTravelTimeMins: 45,
      availableTimeWindow: 'Morning (08:00 - 12:00)',
    };

    try {
      const stored = sessionStorage.getItem('curovia_pending_constraints');
      if (stored) savedConstraints = JSON.parse(stored);
    } catch (e) {}

    try {
      const res = await client.post('/api/plans/activate', {
        prescriptionId: Number(docId),
        selectedOption: options[selectedPlanIndex],
        constraints: savedConstraints,
      });

      if (res.success) {
        navigate('/tasks');
      }
    } catch (err) {
      setError('activate');
      setActivating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center space-y-3">
        <Sparkles className="w-8 h-8 animate-spin text-teal-600 mx-auto" />
        <h3 className="font-bold text-slate-800 text-sm">{t("প্ল্যান তৈরি হচ্ছে…", "Creating care plans…")}</h3>
      </div>
    );
  }

  const currentOption = options[selectedPlanIndex];

  const getCategoryLabel = (cat) => {
    switch (cat) {
      case 'BUDGET_OPTIMIZED':
        return t("সাশ্রয়ী বাজেট প্ল্যান", "Lowest cost plan");
      case 'TRAVEL_OPTIMIZED':
        return t("নিকটবর্তী ও কম দূরত্বের প্ল্যান", "Shortest travel plan");
      default:
        return t("ভারসাম্যপূর্ণ সেরা প্ল্যান", "Balanced plan");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{needsTest && docId
            ? t('প্রেসক্রিপশনের সারাংশ', 'Prescription summary')
            : t('কেয়ার প্ল্যান বেছে নিন', 'Choose a care plan')}</h1>
        </div>

        {currentOption && (
          <button
            onClick={handleActivatePlan}
            disabled={activating}
            className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md transition-all flex-shrink-0"
          >
            <CalendarCheck className="w-4 h-4" />
            <span>{activating ? t("প্ল্যান চালু হচ্ছে...", "Activating plan…") : t("এই প্ল্যানটি নির্বাচন ও চালু করুন", "Select and activate this plan")}</span>
          </button>
        )}
      </div>

      {docId && <PrescriptionMedicineList key={docId} documentId={docId} />}

      {needsTest && docId && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            {t('এই প্রেসক্রিপশনে নিশ্চিত করা কোনো ডায়াগনস্টিক টেস্ট নেই। কেয়ার প্ল্যান তৈরি করতে একটি নিশ্চিত টেস্ট প্রয়োজন।', 'This prescription has no confirmed diagnostic tests. A confirmed test is required to create a care plan.')}
          </p>
          <Link to={`/medications?docId=${encodeURIComponent(docId)}`} className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800">
            {t('ওষুধের সময়সূচি দেখুন', 'View medication schedule')}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {needsTest && !docId && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
          <h2 className="text-lg font-bold text-slate-900">{t('এখনো কোনো কেয়ার প্ল্যান নেই', 'No care plan yet')}</h2>
          <div className="mt-4 flex flex-wrap gap-3 text-sm font-semibold">
            <Link to="/prescriptions/upload"
              className="rounded-xl bg-teal-700 px-4 py-2.5 text-white">
              {t('প্রেসক্রিপশন আপলোড', 'Upload prescription')}
            </Link>
            <Link to="/medications" className="rounded-xl px-4 py-2.5 text-teal-700">
              {t('ওষুধের তালিকা', 'Medications')}
            </Link>
          </div>
        </section>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-red-700">
          {error === 'catalog' ? t('নিশ্চিত করা একটি টেস্ট ক্যাটালগে নেই। টেস্টের নাম যাচাই করুন।', 'A confirmed test is missing from the catalog. Review the test name.')
            : error === 'no-options' ? t('উপযুক্ত প্ল্যান পাওয়া যায়নি। বাজেট ও যাতায়াতের পছন্দ বদলে দেখুন।', 'No suitable plan was found. Review your budget and travel preferences.')
            : error === 'activate' ? t('প্ল্যান চালু করা যায়নি। আবার চেষ্টা করুন।', 'Could not activate the plan. Try again.')
            : t('প্ল্যান লোড করা যায়নি। আবার চেষ্টা করুন।', 'Could not load care plans. Try again.')}
        </div>
      )}

      {/* Plan Option Tabs / Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {options.map((opt, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSelectedPlanIndex(idx)}
            className={`p-5 rounded-2xl border text-left transition-all relative ${
              selectedPlanIndex === idx
                ? 'bg-white border-teal-500 shadow-md ring-2 ring-teal-500/20'
                : 'bg-white/70 border-slate-200 hover:bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full ${
                  opt.planCategory === 'BUDGET_OPTIMIZED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : opt.planCategory === 'TRAVEL_OPTIMIZED'
                    ? 'bg-cyan-100 text-cyan-800'
                    : 'bg-teal-100 text-teal-800'
                }`}
              >
                {getCategoryLabel(opt.planCategory)}
              </span>
              <span className="text-xs font-bold text-teal-700">{t("স্কোর:", "Score:")}{" "}{opt.score}{t("/১০০", "/100")}</span>
            </div>

            <h4 className="font-bold text-slate-900 text-sm mb-2">{opt.primaryProvider?.name}</h4>

            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-600">
                <span>{t("মোট খরচ:", "Total cost:")}</span>
                <span className="font-extrabold text-slate-900 text-sm">৳{Number(opt.totalCost).toLocaleString(t("bn-BD", "en-BD"))}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>{t("যাতায়াত সময়:", "Travel time:")}</span>
                <span className="font-semibold text-slate-700">~{opt.travelTimeMins}{" "}{t("মিনিট", "minutes")}</span>
              </div>
            </div>

            {selectedPlanIndex === idx && (
              <div className="mt-3 pt-2.5 border-t border-teal-100 flex items-center gap-1.5 text-[11px] font-bold text-teal-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{t("বর্তমানে নির্বাচিত প্ল্যান", "Selected plan")}</span>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Selected Plan In-Depth View */}
      {currentOption && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">{t("প্ল্যানের বিস্তারিত", "Plan details")}</span>
              <h3 className="text-xl font-bold text-slate-900 mt-1">{displayPlanTitle(t, currentOption)}</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t("প্রধান ডায়াগনস্টিক সেন্টার:", "Main diagnostic center:")}{" "}{currentOption.primaryProvider?.name} — {currentOption.primaryProvider?.address} ({displayLabel(t, currentOption.primaryProvider?.area)})
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowExplainModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 rounded-xl text-xs font-semibold self-start sm:self-auto transition-colors"
            >
              <Info className="w-3.5 h-3.5 text-teal-600" />
              <span>{t("কেন এই প্ল্যানটি সেরা বিবেচিত হলো?", "Why was this plan recommended?")}</span>
            </button>
          </div>

          {/* Explanation Banner */}
          <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-2xl text-xs text-teal-900 leading-relaxed">
            <span className="font-bold block text-teal-800 mb-1 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {t("সুপারিশের যুক্তি ও সুবিধা:", "Why this plan was recommended:")}
            </span>
            {displayPlanReason(t, currentOption.recommendationReason)}
          </div>

          {/* Scheduled Tasks Timeline */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              {t("টেস্টের তালিকা (", "Tests (")}{currentOption.taskDrafts?.length})
            </h4>

            <div className="space-y-3">
              {currentOption.taskDrafts?.map((task, idx) => (
                <div
                  key={idx}
                  className="p-4 bg-slate-50 hover:bg-slate-100/70 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors"
                >
                  <div className="flex items-start sm:items-center space-x-3">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 ${
                        task.requiresFasting
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-teal-100 text-teal-800'
                      }`}
                    >
                      {task.sequenceOrder}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{task.taskName}</span>
                        {task.requiresFasting && (
                          <span className="text-[10px] bg-amber-500 text-white font-bold px-2 py-0.5 rounded-full">
                            {t("রাতের উপবাস (ফাস্টিং)", "Overnight fasting")}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {task.notes || t("রুটিন ডায়াগনস্টিক টেস্ট প্রটোকল।", "Standard diagnostic test procedure.")}
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right pl-11 sm:pl-0">
                    <span className="text-xs text-slate-400 block">{displayLabel(t, task.scheduledTime)}</span>
                    <span className="font-bold text-slate-800 text-sm">
                      {task.cost > 0 ? `${"৳"}${Number(task.cost).toLocaleString(t("bn-BD", "en-BD"))}` : t("ফলো-আপে অন্তর্ভুক্ত", "Included in follow-up")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <button
              onClick={handleActivatePlan}
              disabled={activating}
              className="px-6 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center gap-2"
            >
              <span>{activating ? t("প্ল্যান চালু হচ্ছে...", "Activating plan…") : t("এই প্ল্যানটি চালু করে টাস্ক ট্র্যাকিং শুরু করুন", "Activate the plan and start tracking")}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Explainability Modal */}
      {showExplainModal && currentOption && (
        <div className="care-dialog-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="CarePlanDashboard-dialog-title" className="care-dialog-panel bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 id="CarePlanDashboard-dialog-title" className="font-bold text-slate-900 text-base flex items-center gap-2">
                <Info className="w-5 h-5 text-teal-600" />
                <span>{t("প্ল্যানের হিসাব", "Plan breakdown")}</span>
              </h3>
              <button
                onClick={() => setShowExplainModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <p>
                <strong>{t("গাণিতিক মূল্যায়ন মানদণ্ড:", "Scoring criteria:")}</strong>
                <br />
                {t("সিস্টেমটি ঢাকার ডায়াগনস্টিক সেন্টারগুলোর মধ্যে নিচের সূত্র অনুযায়ী স্কোর গণনা করেছে:", "The system scored diagnostic centers in Dhaka using these criteria:")}
              </p>
              <ul className="list-disc list-inside space-y-1 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <li>{t("খরচ সাশ্রয়权重 (৪৫%): আনুমানিক মোট খরচ ৳", "Cost savings (45%): Estimated total cost ৳")}{currentOption.totalCost}</li>
                <li>{t("যাতায়াত সুবিধা权重 (৩৫%): আনুমানিক ভ্রমণ সময় ~", "Travel convenience (35%): Estimated travel time ~")}{currentOption.travelTimeMins}{" "}{t("মিনিট", "minutes")}</li>
                <li>{t("সেন্টারের মান ও রেটিং (২০%): রেটিং", "Center rating (20%): Rating")}{" "}{currentOption.primaryProvider?.rating}★</li>
              </ul>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900">
                <strong>{t("রেট কার্ড ডেটা সোর্স:", "Price sources:")}</strong>
                <br />
                {currentOption.primaryProvider?.name}{" "}{t("এর অফিশিয়াল ট্যারিফ রেট কার্ড থেকে সব টেস্টের মূল্য যাচাই করা হয়েছে।", "Test prices were verified against official tariffs.")}
              </div>
              <p className="text-[11px] text-slate-500">
                {t("কড়া নিয়মাবলী: আপনার নির্ধারিত বাজেট সীমার ভেতরে থাকা এবং খালি পেটের টেস্ট সকালে সবার আগে সম্পন্ন করার সিকোয়েন্স বজায় রাখা হয়েছে।", "The plan stays within your budget and schedules fasting tests first in the morning.")}
              </p>
            </div>

            <button
              onClick={() => setShowExplainModal(false)}
              className="w-full py-2.5 bg-teal-600 text-white rounded-xl text-xs font-semibold hover:bg-teal-700"
            >
              {t("বন্ধ করুন", "Close")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
