import { displayLabel } from '../displayLabels';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import client from '../api/client';
import { TrendingDown, Sparkles, Clock } from 'lucide-react';

export default function PriceComparison() {
  const { t } = useDisplayPreferences();
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparisonError, setComparisonError] = useState(false);

  useEffect(() => {
    fetchServicesCatalog();
  }, []);

  useEffect(() => {
    if (selectedServiceId === '') return;
    const request = new AbortController();
    setLoading(true);
    setComparison(null);
    setComparisonError(false);
    client.get(`/api/prices/compare/${selectedServiceId}`, { signal: request.signal })
      .then((response) => {
        if (request.signal.aborted) return;
        if (response.success) setComparison(response.data);
        else setComparisonError(true);
      })
      .catch(() => { if (!request.signal.aborted) setComparisonError(true); })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, [selectedServiceId]);

  const fetchServicesCatalog = async () => {
    try {
      const res = await client.get('/api/services');
      if (res.success && Array.isArray(res.data) && res.data.length > 0) {
        setServices(res.data);
        setSelectedServiceId(res.data[0].id);
      } else {
        setLoading(false);
      }
    } catch (e) {
      console.error('Failed to load services', e);
      setComparisonError(true);
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t("টেস্টের খরচ তুলনা", "Compare test costs")}</h1>
      </div>

      {/* Test Selector Dropdown */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            {t("টেস্ট বেছে নিন", "Choose a test")}
          </label>
          <select
            value={selectedServiceId}
            disabled={services.length === 0}
            onChange={(e) => setSelectedServiceId(Number(e.target.value))}
            className="w-full sm:w-80 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.serviceName} ({displayLabel(t, s.category)})
              </option>
            ))}
          </select>
        </div>

        {comparison && (
          <div className="flex items-center gap-4 text-xs">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">{t("সর্বনিম্ন রেট", "Lowest price")}</span>
              <span className="text-base font-black text-emerald-700">৳{Number(comparison.lowestPrice).toLocaleString(t("bn-BD", "en-BD"))}</span>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="text-slate-500 block text-[10px] uppercase font-bold">{t("সর্বোচ্চ রেট", "Highest price")}</span>
              <span className="text-base font-black text-slate-700">৳{Number(comparison.highestPrice).toLocaleString(t("bn-BD", "en-BD"))}</span>
            </div>
          </div>
        )}
      </div>

      {/* Comparison Results */}
      {loading ? (
        <div className="p-16 text-center space-y-2">
          <Sparkles className="w-8 h-8 animate-spin text-teal-600 mx-auto" />
          <p className="text-xs text-slate-500">{t("যাচাইকৃত সেন্টারের রেট তালিকা যাচাই করা হচ্ছে...", "Loading verified center prices…")}</p>
        </div>
      ) : comparisonError ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {t('টেস্টের দাম লোড করা যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।', 'Could not load test prices. Refresh the page to try again.')}
        </p>
      ) : !comparison?.providers?.length ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 text-xs text-slate-500">
          {t("এই টেস্টের জন্য কোনো মূল্য তালিকা পাওয়া যায়নি।", "No prices were found for this test.")}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Preparation Advice Banner */}
          {comparison.preparationNotes && (
            <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl flex items-start gap-3 text-xs text-teal-900 leading-relaxed">
              <Clock className="w-4 h-4 text-teal-700 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block mb-0.5">{t("টেস্টের প্রস্তুতি সংক্রান্ত নির্দেশনা:", "Test preparation instructions:")}</span>
                {comparison.preparationNotes}
              </div>
            </div>
          )}

          {/* Providers Price Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {comparison.providers.map((p) => {
              const isCheapest = Number(p.effectivePrice) === Number(comparison.lowestPrice);
              const savingsFromMax = Number(comparison.highestPrice) - Number(p.effectivePrice);
              const savingsPercent =
                Number(comparison.highestPrice) > 0
                  ? Math.round((savingsFromMax / Number(comparison.highestPrice)) * 100)
                  : 0;

              return (
                <div
                  key={p.priceId}
                  className={`bg-white rounded-2xl border p-5 shadow-xs transition-all relative flex flex-col justify-between ${
                    isCheapest
                      ? 'border-emerald-400 ring-2 ring-emerald-400/20 bg-emerald-50/10'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {isCheapest && (
                    <div className="absolute -top-2.5 right-4 bg-emerald-600 text-white text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                      {t("সবচেয়ে সাশ্রয়ী", "Lowest price")}
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {displayLabel(t, p.area)}
                      </span>
                      <span className="text-xs font-bold text-amber-600">{p.rating}★</span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm leading-snug">{p.providerName}</h3>

                    <div className="mt-4 flex items-baseline gap-2">
                      <span className="text-2xl font-black text-slate-900">
                        ৳{Number(p.effectivePrice).toLocaleString(t("bn-BD", "en-BD"))}
                      </span>
                      {p.discountPrice && (
                        <span className="text-xs text-slate-400 line-through">
                          ৳{Number(p.regularPrice).toLocaleString(t("bn-BD", "en-BD"))}
                        </span>
                      )}
                    </div>

                    {savingsPercent > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md mt-1.5">
                        <TrendingDown className="w-3 h-3" />
                        {t("সর্বোচ্চ মূল্যের তুলনায়", "Compared with the highest price")}{" "}{savingsPercent}{t("% সাশ্রয়", "% saved")}
                      </span>
                    )}
                  </div>

                  <div className="mt-5 pt-3 border-t border-slate-100 text-[10px] text-slate-400 flex items-center justify-between">
                    <span>{t("উৎস:", "Source:")}{" "}{p.dataSource || t("অফিশিয়াল ট্যারিফ", "Official tariff")}</span>
                    <span>{t("যাচাই:", "Verified:")}{" "}{p.verificationDate}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
