import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import {
  History,
  Sparkles,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  GitCommit,
  CheckCircle2,
  Calendar,
} from 'lucide-react';

export default function PlanHistory() {
  const { t } = useDisplayPreferences();
  const [activePlan, setActivePlan] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const planRes = await client.get('/api/plans/active');
      if (planRes.success && planRes.data) {
        setActivePlan(planRes.data.plan);
        const versionsRes = await client.get(`/api/plans/${planRes.data.plan.id}/versions`);
        if (versionsRes.success) {
          setVersions(versionsRes.data);
        }
      }
    } catch (e) {
      console.error('Failed to load plan history', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center space-y-2">
        <Sparkles className="w-8 h-8 animate-spin text-teal-600 mx-auto" />
        <p className="text-xs text-slate-500">{t("প্ল্যান ইতিহাস লোড হচ্ছে…", "Loading plan history…")}</p>
      </div>
    );
  }

  if (!activePlan) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto shadow-xs">
        <History className="w-12 h-12 text-teal-600 mx-auto mb-3" />
        <h3 className="font-bold text-slate-900 text-base">{t("কোনো প্ল্যান হিস্ট্রি নেই", "No plan history")}</h3>
        <p className="text-xs text-slate-500 mt-1">{t("প্ল্যানের সংস্করণ ইতিহাস দেখতে প্রথমে একটি কেয়ার প্ল্যান তৈরি ও সক্রিয় করুন।", "Create and activate a care plan to see its version history.")}</p>
        <Link
          to="/plans"
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 text-white rounded-xl text-xs font-semibold"
        >
          <span>{t("কেয়ার প্ল্যান দেখুন", "View care plan")}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t("প্ল্যানের ইতিহাস", "Plan history")}</h1>
      </div>

      {/* Version Timeline */}
      <div className="relative pl-6 sm:pl-8 space-y-6 before:absolute before:left-3 sm:before:left-4 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
        {versions.map((ver, idx) => {
          const costDiff =
            ver.previousCost && ver.newCost
              ? Number(ver.newCost) - Number(ver.previousCost)
              : 0;

          return (
            <div key={ver.id} className="relative group">
              {/* Timeline marker */}
              <div className="absolute -left-6 sm:-left-8 top-1.5 w-6 h-6 rounded-full bg-teal-600 border-4 border-white text-white flex items-center justify-center shadow-xs">
                <GitCommit className="w-3 h-3" />
              </div>

              {/* Version Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black bg-teal-50 text-teal-800 px-2.5 py-1 rounded-lg border border-teal-200">
                      {t("সংস্করণ", "Version")}{" "}{ver.versionNumber}{t(".০", ".0")}
                    </span>
                    <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      {ver.triggerEvent === 'INITIAL_GENERATION' ? t("প্রাথমিক প্ল্যান তৈরি", "Initial plan") : t("ডায়নামিক রি-প্ল্যানিং", "Rescheduled plan")}
                    </span>
                  </div>

                  <span className="text-[11px] text-slate-400">
                    {ver.createdAt ? new Date(ver.createdAt).toLocaleString(t("bn-BD", "en-BD")) : t("সাম্প্রতিক", "Latest")}
                  </span>
                </div>

                <p className="text-xs text-slate-700 mt-3 font-medium leading-relaxed">
                  {ver.changesSummary}
                </p>

                {/* Cost Comparison Row */}
                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{t("পূর্ববর্তী খরচ", "Previous cost")}</span>
                    <span className="font-semibold text-slate-700">
                      ৳{Number(ver.previousCost || 0).toLocaleString(t("bn-BD", "en-BD"))}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{t("হালনাগাদ খরচ", "Updated cost")}</span>
                    <span className="font-extrabold text-slate-900">
                      ৳{Number(ver.newCost || 0).toLocaleString(t("bn-BD", "en-BD"))}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] uppercase font-bold">{t("খরচের পার্থক্য", "Cost difference")}</span>
                    <span
                      className={`font-bold flex items-center gap-1 ${
                        costDiff < 0
                          ? 'text-emerald-600'
                          : costDiff > 0
                          ? 'text-amber-600'
                          : 'text-slate-600'
                      }`}
                    >
                      {costDiff < 0 ? (
                        <>
                          <TrendingDown className="w-3.5 h-3.5" />
                          <span>{"-৳"}{Math.abs(costDiff).toLocaleString(t("bn-BD", "en-BD"))}{" "}{t("(সাশ্রয়)", "(saved)")}</span>
                        </>
                      ) : costDiff > 0 ? (
                        <>
                          <TrendingUp className="w-3.5 h-3.5" />
                          <span>+৳{costDiff.toLocaleString(t("bn-BD", "en-BD"))}</span>
                        </>
                      ) : (
                        <span>{t("৳০.০০", "৳0.00")}</span>
                      )}
                    </span>
                  </div>
                </div>

              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
