import { displayLabel } from '../../displayLabels';
import { useDisplayPreferences } from '../../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import {
  DollarSign,
  Edit,
  Building2,
  CheckCircle2,
  Sparkles,
  Search,
} from 'lucide-react';

export default function PriceManagement() {
  const { t } = useDisplayPreferences();
  const [prices, setPrices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [selectedProviderId, setSelectedProviderId] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [editingPrice, setEditingPrice] = useState(null);

  const [editForm, setEditForm] = useState({
    price: '',
    discountPrice: '',
    dataSource: '',
  });

  useEffect(() => {
    fetchProviders();
    fetchPrices();
  }, []);

  const fetchProviders = async () => {
    try {
      const res = await client.get('/api/providers');
      if (res.success) setProviders(res.data);
    } catch (e) {}
  };

  const fetchPrices = async () => {
    try {
      setLoading(true);
      const res = await client.get('/api/prices');
      if (res.success) setPrices(res.data);
    } catch (e) {
      console.error(t("মূল্য তালিকা লোড ব্যর্থ", "Could not load prices."), e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenEdit = (sp) => {
    setEditingPrice(sp);
    setEditForm({
      price: sp.price,
      discountPrice: sp.discountPrice ?? '',
      dataSource: sp.dataSource || t("অফিসিয়াল প্রকাশিত মূল্য তালিকা", "Official published tariff"),
    });
  };

  const handleSavePrice = async (e) => {
    e.preventDefault();
    try {
      await client.post('/api/prices/update', {
        providerId: editingPrice.provider.id,
        serviceId: editingPrice.service.id,
        price: parseFloat(editForm.price),
        discountPrice: editForm.discountPrice === '' ? null : Number(editForm.discountPrice),
        dataSource: editForm.dataSource,
      });
      setEditingPrice(null);
      fetchPrices();
    } catch (e) {
      alert(t("মূল্য আপডেট করতে ব্যর্থ হয়েছে", "Could not update the price."));
    }
  };

  const filteredPrices =
    selectedProviderId === 'ALL'
      ? prices
      : prices.filter((sp) => sp.provider?.id === Number(selectedProviderId));

  return (
    <div className="space-y-6">
      {/* শিরোনাম */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t("মূল্য ব্যবস্থাপনা", "Manage prices")}</h1>
        </div>

        <select
          value={selectedProviderId}
          onChange={(e) => setSelectedProviderId(e.target.value)}
          className="px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 self-start sm:self-auto shadow-xs"
        >
          <option value="ALL">{t("সকল ডায়াগনস্টিক সেন্টার (", "All diagnostic centers (")}{prices.length}{t("টি এন্ট্রি)", "entries)")}</option>
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({displayLabel(t, p.area)})
            </option>
          ))}
        </select>
      </div>

      {/* টেবিল */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 space-y-2">
          <Sparkles className="w-6 h-6 animate-spin text-teal-600 mx-auto" />
          <p className="text-xs">{t("মূল্য রেজিস্ট্রি লোড হচ্ছে...", "Loading the price registry…")}</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="care-table-container overflow-x-auto">
            <table role="table" className="care-adaptive-table w-full text-left text-xs">
              <thead role="rowgroup">
                <tr role="row" className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-semibold">
                  <th role="columnheader" className="py-3 px-4">{t("প্রদানকারী", "Provider")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("ডায়াগনস্টিক পরীক্ষা", "Diagnostic test")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("সাধারণ মূল্য", "Regular price")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("ছাড়ের মূল্য", "Discounted price")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("তথ্যের উৎস", "Source")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("সর্বশেষ যাচাই", "Last verified")}</th>
                  <th role="columnheader" className="py-3 px-4 text-right">{t("কার্যক্রম", "Actions")}</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-slate-100">
                {filteredPrices.map((sp) => (
                  <tr role="row" key={sp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td role="cell" className="py-3 px-4">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("প্রদানকারী", "Provider")}</span>
                      <div className="care-table-value">
                        <span className="font-bold text-slate-900 block">{sp.provider?.name}</span>
                        <span className="text-[10px] text-slate-400">{displayLabel(t, sp.provider?.area)}</span>
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("ডায়াগনস্টিক পরীক্ষা", "Diagnostic test")}</span>
                      <div className="care-table-value">
                        <span className="font-semibold text-slate-800 block">{sp.service?.serviceName}</span>
                        <span className="text-[10px] text-slate-400">{displayLabel(t, sp.service?.category)}</span>
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 font-bold text-slate-900">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("সাধারণ মূল্য", "Regular price")}</span>
                      <div className="care-table-value">
                        ৳{Number(sp.price).toLocaleString(t("bn-BD", "en-BD"))}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 font-extrabold text-teal-700">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("ছাড়ের মূল্য", "Discounted price")}</span>
                      <div className="care-table-value">
                        {sp.discountPrice != null ? `৳${Number(sp.discountPrice).toLocaleString(t("bn-BD", "en-BD"))}` : '—'}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-slate-500 max-w-xs truncate">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("তথ্যের উৎস", "Source")}</span>
                      <div className="care-table-value">
                        {sp.dataSource}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-slate-500">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("সর্বশেষ যাচাই", "Last verified")}</span>
                      <div className="care-table-value">
                        {sp.lastVerifiedDate}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-right">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("কার্যক্রম", "Actions")}</span>
                      <div className="care-table-value">
                        <button
                          onClick={() => handleOpenEdit(sp)}
                          className="text-teal-600 hover:text-teal-800 p-1"
                          title={t("মূল্য আপডেট করুন", "Update price")}
                        >
                          <Edit className="w-4 h-4 inline" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* সম্পাদনা মডাল */}
      {editingPrice && (
        <div className="care-dialog-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="PriceManagement-dialog-title" className="care-dialog-panel bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 id="PriceManagement-dialog-title" className="font-bold text-slate-900 text-base">{t("ডায়াগনস্টিক মূল্য আপডেট করুন", "Update test price")}</h3>
              <button
                onClick={() => setEditingPrice(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1">
              <div><strong>{t("প্রতিষ্ঠান:", "Facility:")}</strong> {editingPrice.provider?.name}</div>
              <div><strong>{t("পরীক্ষা:", "Test:")}</strong> {editingPrice.service?.serviceName}</div>
            </div>

            <form onSubmit={handleSavePrice} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("সাধারণ মূল্য (টাকায়)", "Regular price (BDT)")}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={editForm.price}
                    onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("ছাড়ের মূল্য (টাকায়)", "Discounted price (BDT)")}</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max={editForm.price || undefined}
                    value={editForm.discountPrice}
                    onChange={(e) => setEditForm({ ...editForm, discountPrice: e.target.value })}
                    placeholder={t("ঐচ্ছিক", "Optional")}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold text-teal-700"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">{t("তথ্যের উৎস", "Source")}</label>
                <input
                  type="text"
                  required
                  value={editForm.dataSource}
                  onChange={(e) => setEditForm({ ...editForm, dataSource: e.target.value })}
                  placeholder={t("যেমন: প্রকাশিত মূল্য তালিকা ২০২৬ / শাখা পরিদর্শন", "e.g. 2026 published tariff / branch visit")}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingPrice(null)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
                >
                  {t("বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  {t("মূল্য সংরক্ষণ করুন", "Save price")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
