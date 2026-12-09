import { useDisplayPreferences } from '../../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import client from '../../api/client';
import {
  Layers,
  Plus,
  Edit,
  Trash2,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

export default function ServiceManagement() {
  const { t } = useDisplayPreferences();
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingService, setEditingService] = useState(null);

  const [formData, setFormData] = useState({
    serviceCode: '',
    serviceName: '',
    category: 'PATHOLOGY',
    description: '',
    preparationNotes: '',
    fastingRequired: false,
    turnaroundHours: 12,
  });

  useEffect(() => {
    fetchServices();
  }, []);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await client.get('/api/services');
      if (res.success) setServices(res.data);
    } catch (e) {
      console.error(t("সেবা লোড ব্যর্থ", "Could not load services."), e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAdd = () => {
    setEditingService(null);
    setFormData({
      serviceCode: `TEST-CUSTOM-${Date.now().toString().slice(-4)}`,
      serviceName: '',
      category: 'PATHOLOGY',
      description: '',
      preparationNotes: '',
      fastingRequired: false,
      turnaroundHours: 12,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (s) => {
    setEditingService(s);
    setFormData({
      serviceCode: s.serviceCode,
      serviceName: s.serviceName,
      category: s.category,
      description: s.description || '',
      preparationNotes: s.preparationNotes || '',
      fastingRequired: s.fastingRequired || false,
      turnaroundHours: s.turnaroundHours || 12,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingService) {
        await client.put(`/api/services/${editingService.id}`, formData);
      } else {
        await client.post('/api/services', formData);
      }
      setShowModal(false);
      fetchServices();
    } catch (e) {
      alert(t("ডায়াগনস্টিক সেবা সংরক্ষণ ব্যর্থ হয়েছে", "Could not save the diagnostic service."));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(t("আপনি কি নিশ্চিতভাবে এই সেবাটি মুছতে চান?", "Delete this service?"))) return;
    try {
      await client.delete(`/api/services/${id}`);
      fetchServices();
    } catch (e) {
      alert(t("সেবা মুছতে ব্যর্থ হয়েছে", "Could not delete the service."));
    }
  };

  return (
    <div className="space-y-6">
      {/* শিরোনাম */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t("টেস্ট ব্যবস্থাপনা", "Manage tests")}</h1>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow transition-all self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{t("নতুন পরীক্ষা যোগ করুন", "Add a test")}</span>
        </button>
      </div>

      {/* সেবার টেবিল */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 space-y-2">
          <Sparkles className="w-6 h-6 animate-spin text-teal-600 mx-auto" />
          <p className="text-xs">{t("ডায়াগনস্টিক সেবার তালিকা লোড হচ্ছে...", "Loading diagnostic services…")}</p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="care-table-container overflow-x-auto">
            <table role="table" className="care-adaptive-table w-full text-left text-xs">
              <thead role="rowgroup">
                <tr role="row" className="bg-slate-50 border-b border-slate-200 text-slate-400 uppercase font-semibold">
                  <th role="columnheader" className="py-3 px-4">{t("পরীক্ষার কোড ও নাম", "Test code and name")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("বিভাগ", "Category")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("উপবাসের প্রয়োজন", "Fasting required")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("ফলাফলের সময়", "Result time")}</th>
                  <th role="columnheader" className="py-3 px-4">{t("প্রস্তুতির নির্দেশনা", "Preparation instructions")}</th>
                  <th role="columnheader" className="py-3 px-4 text-right">{t("কার্যক্রম", "Actions")}</th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr role="row" key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td role="cell" className="py-3 px-4">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("পরীক্ষার কোড ও নাম", "Test code and name")}</span>
                      <div className="care-table-value">
                        <span className="font-bold text-slate-900 block">{s.serviceName}</span>
                        <span className="text-[10px] text-teal-700 font-mono font-semibold">{s.serviceCode}</span>
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("বিভাগ", "Category")}</span>
                      <div className="care-table-value">
                        <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                          {s.category === 'PATHOLOGY' ? t("প্যাথলজি", "Pathology") :
                           s.category === 'BIOCHEMISTRY' ? t("বায়োকেমিস্ট্রি", "Biochemistry") :
                           s.category === 'RADIOLOGY' ? t("রেডিওলজি", "Radiology") :
                           s.category === 'CARDIOLOGY' ? t("কার্ডিওলজি", "Cardiology") :
                           s.category === 'IMAGING' ? t("ইমেজিং", "Imaging") : s.category}
                        </span>
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("উপবাসের প্রয়োজন", "Fasting required")}</span>
                      <div className="care-table-value">
                        {s.fastingRequired ? (
                          <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                            {t("উপবাস (৮-১০ ঘণ্টা)", "Fasting (8–10 hours)")}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 font-medium">{t("প্রযোজ্য নয়", "Not applicable")}</span>
                        )}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-slate-600">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("ফলাফলের সময়", "Result time")}</span>
                      <div className="care-table-value">
                        {s.turnaroundHours}{" "}{t("ঘণ্টা", "hours")}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-slate-500 max-w-xs truncate">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("প্রস্তুতির নির্দেশনা", "Preparation instructions")}</span>
                      <div className="care-table-value">
                        {s.preparationNotes || t("সাধারণ নির্দেশনা", "General instructions")}
                      </div>
                    </td>
                    <td role="cell" className="py-3 px-4 text-right space-x-2">
                      <span className="care-mobile-cell-label" aria-hidden="true">{t("কার্যক্রম", "Actions")}</span>
                      <div className="care-table-value">
                        <button
                          onClick={() => handleOpenEdit(s)}
                          className="text-teal-600 hover:text-teal-800 p-1"
                          title={t("সম্পাদনা করুন", "Edit")}
                        >
                          <Edit className="w-4 h-4 inline" />
                        </button>
                        <button
                          onClick={() => handleDelete(s.id)}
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

      {/* মডাল */}
      {showModal && (
        <div className="care-dialog-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="ServiceManagement-dialog-title" className="care-dialog-panel bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 id="ServiceManagement-dialog-title" className="font-bold text-slate-900 text-base">
                {editingService ? t("ডায়াগনস্টিক সেবা সম্পাদনা করুন", "Edit diagnostic service") : t("নতুন ডায়াগনস্টিক সেবা যোগ করুন", "Add diagnostic service")}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("সেবার কোড", "Service code")}</label>
                  <input
                    type="text"
                    required
                    value={formData.serviceCode}
                    onChange={(e) => setFormData({ ...formData, serviceCode: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-[11px]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("বিভাগ", "Category")}</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  >
                    <option value="PATHOLOGY">{t("প্যাথলজি", "Pathology")}</option>
                    <option value="BIOCHEMISTRY">{t("বায়োকেমিস্ট্রি", "Biochemistry")}</option>
                    <option value="RADIOLOGY">{t("রেডিওলজি", "Radiology")}</option>
                    <option value="CARDIOLOGY">{t("কার্ডিওলজি", "Cardiology")}</option>
                    <option value="IMAGING">{t("ইমেজিং / আল্ট্রাসাউন্ড", "Imaging / Ultrasound")}</option>
                    <option value="MICROBIOLOGY">{t("মাইক্রোবায়োলজি", "Microbiology")}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">{t("সেবার নাম", "Service name")}</label>
                <input
                  type="text"
                  required
                  value={formData.serviceName}
                  onChange={(e) => setFormData({ ...formData, serviceName: e.target.value })}
                  placeholder={t("যেমন: ফাস্টিং ব্লাড সুগার (FBS)", "e.g. Fasting Blood Sugar (FBS)")}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-bold"
                />
              </div>

              <div className="grid grid-cols-1 min-[480px]:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 pt-5">
                  <input
                    type="checkbox"
                    id="fastingCheck"
                    checked={formData.fastingRequired}
                    onChange={(e) => setFormData({ ...formData, fastingRequired: e.target.checked })}
                    className="w-4 h-4 accent-teal-600 rounded"
                  />
                  <label htmlFor="fastingCheck" className="font-semibold text-slate-700 cursor-pointer">
                    {t("উপবাস প্রয়োজন", "Fasting required")}
                  </label>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">{t("ফলাফলের সময় (ঘণ্টায়)", "Result time (hours)")}</label>
                  <input
                    type="number"
                    value={formData.turnaroundHours}
                    onChange={(e) => setFormData({ ...formData, turnaroundHours: parseInt(e.target.value) || 12 })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">{t("প্রস্তুতির নির্দেশনা", "Preparation instructions")}</label>
                <textarea
                  rows={2}
                  value={formData.preparationNotes}
                  onChange={(e) => setFormData({ ...formData, preparationNotes: e.target.value })}
                  placeholder={t("যেমন: ৮-১০ ঘণ্টা উপবাস আবশ্যক, শুধুমাত্র পানি পান করা যাবে...", "e.g. Preparation instructions from the provider")}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl"
                />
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
                  {t("সেবা সংরক্ষণ করুন", "Save service")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
