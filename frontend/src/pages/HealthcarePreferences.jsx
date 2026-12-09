import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PrescriptionMedicineList from '../components/PrescriptionMedicineList';
import {
  Sliders,
  DollarSign,
  MapPin,
  Car,
  Clock,
  ArrowRight,
} from 'lucide-react';

export default function HealthcarePreferences() {
  const { t } = useDisplayPreferences();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const docId = searchParams.get('docId');

  const [formData, setFormData] = useState({
    maxBudget: 5000,
    preferredArea: 'Dhanmondi',
    transportMode: 'RICKSHAW',
    maxTravelTimeMins: 45,
    availableTimeWindow: 'Morning (08:00 - 12:00)',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    sessionStorage.setItem('curovia_pending_constraints', JSON.stringify(formData));
    navigate(docId ? `/plans?docId=${encodeURIComponent(docId)}` : '/plans');
  };

  return (
    <div className={`mx-auto max-w-3xl space-y-6 ${docId ? '' : 'lg:flex lg:min-h-[calc(100dvh-11rem)] lg:flex-col lg:justify-center'}`}>
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{t("বাজেট ও পছন্দ", "Budget and preferences")}</h1>
      </div>

      {docId && <PrescriptionMedicineList key={docId} documentId={docId} />}

      {/* Main Preferences Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-5">
        {/* Budget */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="max-budget" className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <DollarSign className="w-4 h-4 text-teal-600" />
              <span>{t("সর্বোচ্চ বাজেট সীমা (টাকা)", "Maximum budget (BDT)")}</span>
            </label>
          </div>
          <input
            type="number"
            id="max-budget"
            min={1}
            required
            value={formData.maxBudget || ''}
            onChange={(e) => setFormData({ ...formData, maxBudget: Number(e.target.value) })}
            className="w-full max-w-44 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {[2500, 5000, 10000].map((amount) => (
              <button key={amount} type="button" aria-pressed={formData.maxBudget === amount}
                onClick={() => setFormData((previous) => ({ ...previous, maxBudget: amount }))}
                className={`rounded-lg border px-3 py-1 text-xs font-semibold ${formData.maxBudget === amount ? 'border-teal-600 bg-teal-700 text-white' : 'border-slate-300 text-slate-700'}`}>
                ৳{amount.toLocaleString(t('bn-BD', 'en-BD'))}
              </button>
            ))}
          </div>
        </div>

        {/* Preferred Area & Max Travel Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-teal-600" />
              <span>{t("পছন্দের ডায়াগনস্টিক এলাকা", "Preferred area")}</span>
            </label>
            <select
              value={formData.preferredArea}
              onChange={(e) => setFormData({ ...formData, preferredArea: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="Dhanmondi">{t("ধানমন্ডি (প্রধান মেডিকেল জোন)", "Dhanmondi")}</option>
              <option value="Panthapath">{t("পান্থপথ (হাসপাতাল এলাকা)", "Panthapath")}</option>
              <option value="Mirpur">{t("মিরপুর (সেকশন ১০/১১)", "Mirpur (Sections 10 and 11)")}</option>
              <option value="Banani">{t("বনানী", "Banani")}</option>
              <option value="Uttara">{t("উত্তরা", "Uttara")}</option>
              <option value="Bashundhara">{t("বসুন্ধরা আবাসিক এলাকা", "Bashundhara Residential Area")}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
              <Car className="w-4 h-4 text-teal-600" />
              <span>{t("পছন্দের যাতায়াত মাধ্যম", "Preferred transport")}</span>
            </label>
            <select
              value={formData.transportMode}
              onChange={(e) => setFormData({ ...formData, transportMode: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="RICKSHAW">{t("রিকশা (লোকাল যাতায়াত)", "Rickshaw")}</option>
              <option value="CAR_RIDESHARE">{t("সিএনজি / কার / রাইডশেয়ার", "CNG, car or rideshare")}</option>
              <option value="WALKING">{t("হাঁটা দূরত্ব (কাছের সেন্টার)", "Walking")}</option>
              <option value="BUS">{t("পাবলিক বাস", "Public bus")}</option>
              <option value="AMBULANCE">{t("রোগী পরিবহন / অ্যাম্বুলেন্স", "Patient transport / ambulance")}</option>
            </select>
          </div>
        </div>


        {/* Available Time Window */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-teal-600" />
              <span>{t("উপযুক্ত সময়সূচি", "Preferred time")}</span>
            </label>
            <select
              value={formData.availableTimeWindow}
              onChange={(e) => setFormData({ ...formData, availableTimeWindow: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="Morning (08:00 - 12:00)">{t("সকাল (০৮:০০ - ১২:০০)", "Morning (8 am–noon)")}</option>
              <option value="Afternoon (02:00 - 06:00)">{t("দুপুর (০২:০০ - ০৬:০০)", "Afternoon (2–6 pm)")}</option>
              <option value="Evening (06:00 - 10:00)">{t("সন্ধ্যা (০৬:০০ - ১০:০০)", "Evening (6–10 pm)")}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              {t("সর্বোচ্চ যাতায়াত সময় (মিনিট)", "Maximum travel time (minutes)")}
            </label>
            <input
              type="number"
              min={15}
              max={120}
              value={formData.maxTravelTimeMins}
              onChange={(e) => setFormData({ ...formData, maxTravelTimeMins: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>


        <button
          type="submit"
          className="w-full py-3.5 bg-teal-600 hover:bg-teal-700 text-white font-bold rounded-xl text-sm shadow-md transition-all flex items-center justify-center gap-2"
        >
          <Sliders className="w-4 h-4" />
          <span>{t("প্ল্যান তৈরি করুন", "Generate plans")}</span>
        </button>
      </form>
    </div>
  );
}
