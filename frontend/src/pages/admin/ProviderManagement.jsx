import { displayLabel } from '../../displayLabels';
import { useDisplayPreferences } from '../../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import {
  Building2,
  Plus,
  Edit,
  Trash2,
  MapPin,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export default function ProviderManagement() {
  const { t } = useDisplayPreferences();
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProvider, setEditingProvider] = useState(null);

  const [formData, setFormData] = useState({
    name: '',
    providerType: 'DIAGNOSTIC_CENTER',
    address: '',
    area: 'Dhanmondi',
    city: 'Dhaka',
    contactPhone: '',
    email: '',
    openingHours: '07:00 AM - 10:00 PM',
    rating: 4.5,
    verificationDate: new Date().toISOString().split('T')[0],
    isActive: true,
  });

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    try {
      setLoading(true);
      const res = await client.get('/api/providers');
      if (res.success) setProviders(res.data);
    } catch (e) {
      console.error(t("প্রদানকারী লোড ব্যর্থ", "Could not load providers."), e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingProvider(null);
    setFormData({
      name: '',
      providerType: 'DIAGNOSTIC_CENTER',
      address: '',
      area: 'Dhanmondi',
      city: 'Dhaka',
      contactPhone: '',
      email: '',
      openingHours: '07:00 AM - 10:00 PM',
      rating: 4.5,
      verificationDate: new Date().toISOString().split('T')[0],
      isActive: true,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProvider(p);
    setFormData({
      name: p.name,
      providerType: p.providerType,
      address: p.address,
      area: p.area,
      city: p.city || 'Dhaka',
      contactPhone: p.contactPhone || '',
      email: p.email || '',
      openingHours: p.openingHours || '07:00 AM - 10:00 PM',
      rating: p.rating || 4.5,
      verificationDate: p.verificationDate || new Date().toISOString().split('T')[0],
      isActive: p.isActive,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingProvider) {
        await client.put(`/api/providers/${editingProvider.id}`, formData);
      } else {
        await client.post('/api/providers', formData);
      }
      setShowModal(false);
      fetchProviders();
    } catch (e) {
      alert(t("প্রদানকারী সংরক্ষণ ব্যর্থ হয়েছে", "Could not save the provider."));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("আপনি কি নিশ্চিতভাবে এই প্রদানকারী মুছতে চান?", "Delete this healthcare provider?"))) return;
    try {
      await client.delete(`/api/providers/${id}`);
      fetchProviders();
    } catch (e) {
      alert(t("প্রদানকারী মুছতে ব্যর্থ হয়েছে", "Could not delete the provider."));
    }
  };

  return (
    <div className="space-y-6">
      {/* শিরোনাম */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t("সেন্টার ব্যবস্থাপনা", "Manage centers")}</h1>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{t("নতুন প্রদানকারী যোগ করুন", "Add a provider")}</span>
        </button>
      </div>

      {/* টেবিল */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 space-y-2">
          <Sparkles className="w-6 h-6 animate-spin text-teal-600 mx-auto" />
          <p className="text-xs">{t("প্রদানকারীর তথ্য লোড হচ্ছে...", "Loading provider details…")}</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="care-table-container overflow-x-auto">
            <table role="table" className="care-adaptive-table w-full text-left text-xs">
              <thead role="rowgroup">
                <tr role="row" className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-semibold">
                  <th role="columnheader" className="py-3 px-4">{t("প্রদানকারীর বিবরণ", "Provider details")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("ধরন", "Type")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("এলাকা ও ঠিকানা", "Area and address")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("রেটিং", "Rating")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("সর্বশেষ যাচাই", "Last verified")}</th>
                  <th role="columnheader" className="py-3 px-4 text-right">{t("কার্যক্রম", "Actions")}</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-slate-100">
                {providers.map((p) => (
                  <tr role="row" key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td role="cell" className="py-3 px-4">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("প্রদানকারীর বিবরণ", "Provider details")}</span>
                      <div className="care-table-value">
                        <span className="font-bold text-slate-900 block">{p.name}</span>
                        <span className="text-[11px] text-slate-400">{p.contactPhone}</span>
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("ধরন", "Type")}</span>
                      <div className="care-table-value">
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          {p.providerType === 'DIAGNOSTIC_CENTER' ? t("ডায়াগনস্টিক সেন্টার", "Diagnostic center") :
                           p.providerType === 'HOSPITAL' ? t("হাসপাতাল", "Hospital") :
                           p.providerType === 'CLINIC' ? t("ক্লিনিক", "Clinic") : p.providerType}
                        </span>
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-slate-600">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("এলাকা ও ঠিকানা", "Area and address")}</span>
                      <div className="care-table-value">
                        <span className="font-semibold text-slate-800">{displayLabel(t, p.area)}</span>
                        <span className="text-[11px] text-slate-400 block">{p.address}</span>
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 font-bold text-amber-600">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("রেটিং", "Rating")}</span>
                      <div className="care-table-value">
                        {p.rating}★
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-slate-500">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("সর্বশেষ যাচাই", "Last verified")}</span>
                      <div className="care-table-value">
                        {p.verificationDate}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-right space-x-2">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("কার্যক্রম", "Actions")}</span>
                      <div className="care-table-value">
                        <button
                          onClick={() => handleOpenEdit(p)}
                          className="text-teal-600 hover:text-teal-800 p-1"
                          title={t("সম্পাদনা করুন", "Edit")}
                        >
                          <Edit className="w-4 h-4 inline" />
                        </button>
                        <button
                          onClick={() => handleDelete(p.id)}
                          className="text-red-500 hover:text-red-700 p-1"
                          title={t("মুছুন", "Delete")}
                        >
                          <Trash2 className="w-4 h-4 inline" />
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

      {/* যোগ / সম্পাদনা মডাল */}
      {showModal && (
        <div className="care-dialog-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="ProviderManagement-dialog-title" className="care-dialog-panel bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 id="ProviderManagement-dialog-title" className="font-bold text-slate-900 text-base">
                {editingProvider ? t("প্রদানকারী সম্পাদনা করুন", "Edit provider") : t("নতুন স্বাস্থ্যসেবা প্রদানকারী যোগ করুন", "Add healthcare provider")}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">{t("প্রতিষ্ঠানের নাম", "Facility name")}</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("প্রতিষ্ঠানের ধরন", "Facility type")}</label>
                  <select
                    value={formData.providerType}
                    onChange={(e) => setFormData({ ...formData, providerType: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="DIAGNOSTIC_CENTER">{t("ডায়াগনস্টিক সেন্টার", "Diagnostic center")}</option>
                    <option value="HOSPITAL">{t("হাসপাতাল ল্যাব", "Hospital laboratory")}</option>
                    <option value="CLINIC">{t("বিশেষায়িত ক্লিনিক", "Specialist clinic")}</option>
                    <option value="LAB">{t("স্বাধীন প্যাথলজি ল্যাব", "Independent pathology laboratory")}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("এলাকা (ঢাকা)", "Area (Dhaka)")}</label>
                  <select
                    value={formData.area}
                    onChange={(e) => setFormData({ ...formData, area: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="Dhanmondi">{t("ধানমন্ডি", "Dhanmondi")}</option>
                    <option value="Panthapath">{t("পান্থপথ", "Panthapath")}</option>
                    <option value="Mirpur">{t("মিরপুর", "Mirpur")}</option>
                    <option value="Banani">{t("বনানী", "Banani")}</option>
                    <option value="Uttara">{t("উত্তরা", "Uttara")}</option>
                    <option value="Bashundhara">{t("বসুন্ধরা", "Bashundhara")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">{t("পূর্ণ ঠিকানা", "Full address")}</label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("যোগাযোগ নম্বর", "Contact number")}</label>
                  <input
                    type="text"
                    value={formData.contactPhone}
                    onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("খোলার সময়", "Opening hours")}</label>
                  <input
                    type="text"
                    value={formData.openingHours}
                    onChange={(e) => setFormData({ ...formData, openingHours: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("রেটিং (১.০ থেকে ৫.০)", "Rating (1.0 to 5.0)")}</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("যাচাইয়ের তারিখ", "Verification date")}</label>
                  <input
                    type="date"
                    value={formData.verificationDate}
                    onChange={(e) => setFormData({ ...formData, verificationDate: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200"
                >
                  {t("বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold shadow"
                >
                  {t("প্রদানকারী সংরক্ষণ করুন", "Save provider")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
