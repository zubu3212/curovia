import { displayLabel } from '../displayLabels';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import client from '../api/client';
import {
  Building2,
  Search,
  MapPin,
  Phone,
  Clock,
  ShieldCheck,
  Sparkles,
  ExternalLink,
} from 'lucide-react';

export default function ProviderSearch() {
  const { t } = useDisplayPreferences();
  const [providers, setProviders] = useState([]);
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [providerPrices, setProviderPrices] = useState([]);
  const [loadingPrices, setLoadingPrices] = useState(false);

  useEffect(() => {
    fetchProviders();
  }, [area]);

  const fetchProviders = async () => {
    try {
      setLoading(true);
      let url = '/api/providers';
      const params = [];
      if (query.trim()) params.push(`query=${encodeURIComponent(query.trim())}`);
      if (area !== 'ALL') params.push(`area=${encodeURIComponent(area)}`);
      if (params.length > 0) url += `?${params.join('&')}`;

      const res = await client.get(url);
      if (res.success) {
        setProviders(res.data);
      }
    } catch (e) {
      console.error('Failed to load providers', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchProviders();
  };

  const handleInspectTariff = async (provider) => {
    setSelectedProvider(provider);
    setLoadingPrices(true);
    try {
      const res = await client.get(`/api/prices/provider/${provider.id}`);
      if (res.success) {
        setProviderPrices(res.data);
      }
    } catch (e) {
      console.error('Failed to load provider prices', e);
    } finally {
      setLoadingPrices(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t("ডায়াগনস্টিক সেন্টার", "Diagnostic centers")}</h1>
      </div>

      {/* Filter and Search Bar */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("সেন্টারের নাম লিখুন (যেমন: পপুলার, ইবনে সিনা, স্কয়ার)...", "Search for a diagnostic center…")}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="ALL">{t("সকল এলাকা (ঢাকা)", "All areas in Dhaka")}</option>
          <option value="Dhanmondi">{t("ধানমন্ডি", "Dhanmondi")}</option>
          <option value="Panthapath">{t("পান্থপথ", "Panthapath")}</option>
          <option value="Mirpur">{t("মিরপুর", "Mirpur")}</option>
          <option value="Banani">{t("বনানী", "Banani")}</option>
          <option value="Uttara">{t("উত্তরা", "Uttara")}</option>
          <option value="Bashundhara">{t("বসুন্ধরা", "Bashundhara")}</option>
        </select>

        <button
          type="submit"
          className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
        >
          {t("অনুসন্ধান", "Search")}
        </button>
      </form>

      {/* Provider Cards */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 space-y-2">
          <Sparkles className="w-6 h-6 animate-spin text-teal-600 mx-auto" />
          <p className="text-xs">{t("ভেরিফাইড সেন্টার অনুসন্ধান করা হচ্ছে...", "Searching verified centers…")}</p>
        </div>
      ) : providers.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-3xl border border-slate-200 text-slate-500 text-xs">
          {t("আপনার অনুসন্ধানের সাথে কোনো স্বাস্থ্যসেবা কেন্দ্র মেলেনি।", "No healthcare centers match your search.")}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {providers.map((p) => (
            <div
              key={p.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-400 transition-all flex flex-col justify-between"
            >
              <div>

                <h3 className="font-bold text-slate-900 text-base leading-snug">{p.name}</h3>

                <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                    <span>{p.address} ({displayLabel(t, p.area)})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span>{p.openingHours || t("সকাল ০৭:০০ - রাত ১০:০০", "7:00 am to 10:00 pm")}</span>
                  </div>
                  {p.contactPhone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                      <span>{p.contactPhone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{t("যাচাই:", "Verified:")}{" "}{p.verificationDate}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleInspectTariff(p)}
                  className="text-xs font-bold text-teal-700 hover:text-teal-900 hover:underline flex items-center gap-1"
                >
                  <span>{t("মূল্য তালিকা দেখুন", "View prices")}</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Provider Rates Modal */}
      {selectedProvider && (
        <div className="care-dialog-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div role="dialog" aria-modal="true" aria-labelledby="ProviderSearch-dialog-title" className="care-dialog-panel bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 id="ProviderSearch-dialog-title" className="font-bold text-slate-900 text-base">{selectedProvider.name}</h3>
                <p className="text-xs text-slate-500">{selectedProvider.address}</p>
              </div>
              <button
                onClick={() => setSelectedProvider(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-bold uppercase text-slate-400 block mb-2">{t("যাচাইকৃত অফিসিয়াল টেস্ট রেট", "Verified test prices")}</span>
              {loadingPrices ? (
                <p className="text-xs text-slate-400">{t("মূল্য তালিকা লোড হচ্ছে...", "Loading prices…")}</p>
              ) : providerPrices.length === 0 ? (
                <p className="text-xs text-slate-400">{t("এই সেন্টারের কোনো মূল্য রেকর্ড এখনো যুক্ত হয়নি।", "No prices have been added for this center.")}</p>
              ) : (
                providerPrices.map((sp) => (
                  <div
                    key={sp.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="break-words font-semibold text-slate-800 block">{sp.service?.serviceName}</span>
                      <span className="text-[10px] text-slate-400">{displayLabel(t, sp.service?.category)}</span>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="font-bold text-teal-800 block">
                        ৳{Number(sp.discountPrice || sp.price).toLocaleString(t("bn-BD", "en-BD"))}
                      </span>
                      {sp.discountPrice && (
                        <span className="text-[10px] text-slate-400 line-through">
                          ৳{Number(sp.price).toLocaleString(t("bn-BD", "en-BD"))}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <button
              onClick={() => setSelectedProvider(null)}
              className="w-full py-2.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
            >
              {t("বন্ধ করুন", "Close")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
