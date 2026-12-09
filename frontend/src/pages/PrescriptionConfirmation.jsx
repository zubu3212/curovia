import { displayLabel } from '../displayLabels';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import { useMedicationReminders } from '../context/MedicationReminderContext';
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../api/client';
import PrescriptionRescan from '../components/PrescriptionRescan';
import {
  CheckCircle2,
  XCircle,
  Edit3,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  FileText,
  PlusCircle,
  Pill,
  Microscope,
  Stethoscope,
  X,
  HelpCircle,
} from 'lucide-react';

const isMedicine = (type) => type === 'MEDICATION' || type === 'MEDICATION_NOTICE';
const medicineKey = (name) => (name ?? '').replace(/\s*\([^()]*\)\s*$/, '')
  .toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export default function PrescriptionConfirmation() {
  const { t } = useDisplayPreferences();
  const reminderSettings = useMedicationReminders();
  const { id } = useParams();
  const navigate = useNavigate();

  const [prescription, setPrescription] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rescanning, setRescanning] = useState(false);
  const [rescanMessage, setRescanMessage] = useState('');
  const [error, setError] = useState('');

  // Manual Add Modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newItemType, setNewItemType] = useState('DIAGNOSTIC_TEST');
  const [newItemName, setNewItemName] = useState('');
  const [newItemInstruction, setNewItemInstruction] = useState('');
  const [newItemTiming, setNewItemTiming] = useState('সকাল (খালি পেটে)');
  const [addingItem, setAddingItem] = useState(false);

  useEffect(() => {
    fetchPrescriptionData();
  }, [id]);

  const fetchPrescriptionData = async () => {
    try {
      setLoading(true);
      const prescRes = await client.get(`/api/prescriptions/${id}`);
      if (prescRes.success) setPrescription(prescRes.data);

      const itemsRes = await client.get(`/api/prescriptions/${id}/instructions`);
      if (itemsRes.success) {
        const mapped = itemsRes.data.map((item) => {
          let editedName = item.userEditedName ?? item.itemName ?? '';
          let editedInstruction = item.userEditedInstruction ?? item.instructionText ?? '';
          const isMedication = item.itemType === 'MEDICATION' || item.itemType === 'MEDICATION_NOTICE';
          if (isMedication && editedName.trim() === editedInstruction.trim()) {
            const frequency = /(?<![0-9০-৯+])[0-9০-৯]\s*[+＋]\s*[0-9০-৯](?:\s*[+＋]\s*[0-9০-৯])?(?![0-9০-৯]|\s*[+＋])/u.exec(editedInstruction);
            if (frequency) {
              editedName = editedName.slice(0, frequency.index).replace(/[\s:;,(-]+$/, '');
              editedInstruction = editedInstruction.slice(frequency.index);
            } else {
              editedInstruction = '';
            }
          }
          return {
            ...item,
            status: item.confirmationStatus === 'PENDING' && !isMedication && !item.isUncertain
              ? 'CONFIRMED'
              : item.confirmationStatus ?? 'PENDING',
            editedName,
            editedInstruction,
            notes: item.userNotes || '',
          };
        });
        setItems(mapped);
      }
    } catch (e) {
      setError(t("প্রেসক্রিপশনের তথ্য লোড করতে ব্যর্থ হয়েছে", "Could not load the prescription."));
    } finally {
      setLoading(false);
    }
  };

  const updateItemStatus = (idx, status) => {
    const updated = [...items];
    updated[idx].status = status;
    setItems(updated);
  };

  const updateItemField = (idx, field, value) => {
    const updated = [...items];
    updated[idx][field] = value;
    if (updated[idx].status === 'CONFIRMED' && (field === 'editedName' || field === 'editedInstruction')) {
      updated[idx].status = 'EDITED';
    }
    setItems(updated);
  };

  const handleManualAdd = async (e) => {
    e.preventDefault();
    if (!newItemName.trim()) return;

    setAddingItem(true);
    try {
      const res = await client.post('/api/instructions/manual', {
        documentId: Number(id),
        itemType: newItemType,
        itemName: newItemName.trim(),
        instructionText: newItemInstruction.trim(),
        timingText: newItemTiming,
      });

      if (res.success && res.data) {
        const created = {
          instructionId: res.data.id,
          documentId: Number(id),
          itemType: res.data.itemType,
          itemName: res.data.itemName,
          instructionText: res.data.instructionText,
          timingText: res.data.timingText,
          confidenceScore: 1.0,
          isUncertain: false,
          status: 'CONFIRMED',
          editedName: res.data.itemName,
          editedInstruction: res.data.instructionText,
          notes: t("ম্যানুয়ালি যুক্ত", "Added manually"),
        };
        setItems((prev) => [...prev, created]);
        setShowAddModal(false);
        setNewItemName('');
        setNewItemInstruction('');
      }
    } catch (err) {
      alert(t("আইটেম যোগ করতে ব্যর্থ হয়েছে", "Could not add the item."));
    } finally {
      setAddingItem(false);
    }
  };

  const handleConfirmAndProceed = async () => {
    setSaving(true);
    setError('');

    const payload = {
      documentId: Number(id),
      confirmations: items.map((it) => ({
        instructionId: it.instructionId,
        status: it.status,
        userEditedName: it.editedName,
        userEditedInstruction: it.editedInstruction,
        userNotes: it.notes,
      })),
    };

    try {
      const res = await client.post('/api/instructions/confirm', payload);
      if (res.success) {
        const durations = items.filter((item) => isMedicine(item.itemType) &&
          (item.status === 'CONFIRMED' || item.status === 'EDITED') &&
          item.editedName.trim() && item.durationDays !== undefined);
        if (durations.length) reminderSettings?.saveReviewedDurations(id, durations);
        const hasConfirmedTest = items.some((item) =>
          item.itemType === 'DIAGNOSTIC_TEST' && (item.status === 'CONFIRMED' || item.status === 'EDITED')
        );
        navigate(hasConfirmedTest ? `/preferences?docId=${id}` : `/plans?docId=${id}`);
      }
    } catch (err) {
      setError(t("তথ্য সংরক্ষণ করা যায়নি", "Could not save the review."));
      setSaving(false);
    }
  };

  const confirmedCount = items.filter((i) => i.status === 'CONFIRMED' || i.status === 'EDITED').length;
  const orderedItems = items.map((item, idx) => ({ item, idx })).sort((a, b) =>
    Number(isMedicine(b.item.itemType)) - Number(isMedicine(a.item.itemType))
  );

  const rescanSavedPhoto = async () => {
    setRescanning(true);
    setRescanMessage('');
    try {
      const response = await client.post(`/api/prescriptions/${id}/rescan-instructions`);
      if (!response.success || !Array.isArray(response.data)) throw new Error('Rescan failed');
      if (prescription?.uploadStatus === 'FAILED' && items.length === 0) {
        await fetchPrescriptionData();
        return;
      }
      const matches = new Map();
      const scanned = response.data.filter((item) => isMedicine(item.item_type));
      const existing = items.filter((item) => isMedicine(item.itemType));
      for (const item of existing) {
        const key = medicineKey(item.itemName);
        if (!key || existing.filter((other) => medicineKey(other.itemName) === key).length !== 1) continue;
        const candidates = scanned.filter((other) => medicineKey(other.item_name) === key);
        if (candidates.length === 1 && candidates[0].instruction_text?.trim()) {
          matches.set(item.instructionId, candidates[0].instruction_text);
        }
      }
      setItems((current) => current.map((item) => {
        const dose = matches.get(item.instructionId);
        if (String(item.documentId) !== id || !dose || item.status === 'REJECTED'
            || item.editedInstruction?.trim()) return item;
        return { ...item, editedInstruction: dose, status: 'PENDING', isUncertain: true,
          conflictNote: 'শনাক্ত করা ডোজ প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।' };
      }));
      setRescanMessage(t('খালি ডোজের ঘরগুলো দেখুন।', 'Check the dose fields for new suggestions.'));
    } catch (failure) {
      setRescanMessage(failure.status === 503
        ? t('স্ক্যানার এখনও প্রস্তুত নয়। ছবিটি সেভ আছে।', 'The scanner is still unavailable. Your image is saved.')
        : t('সংরক্ষিত ছবি স্ক্যান করা যায়নি।', 'Could not rescan the saved photo.'));
    } finally {
      setRescanning(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-500 space-y-3">
        <Sparkles className="w-8 h-8 animate-spin text-teal-600 mx-auto" />
        <p className="text-sm font-medium">{t("প্রেসক্রিপশনের লেখা ও এআই ডেটা যাচাই করা হচ্ছে...", "Loading prescription review…")}</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t("প্রেসক্রিপশন যাচাই", "Review prescription")}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-white border border-teal-600 text-teal-700 hover:bg-teal-50 font-bold rounded-xl text-xs transition-all shadow-xs"
          >
            <PlusCircle className="w-4 h-4 text-teal-600" />
            <span>{t("টেস্ট বা ওষুধ যোগ করুন", "Add a test or medicine")}</span>
          </button>

          <button
            onClick={handleConfirmAndProceed}
            disabled={saving || confirmedCount === 0}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow transition-all flex-shrink-0"
          >
            <span>{saving ? t("সংরক্ষণ হচ্ছে...", "Saving…") : `${t("নিশ্চিত করুন (", "Confirm (")}${confirmedCount}${t(" টি) ও প্ল্যান", " items) and continue")}`}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unreadable or 0 Items Warning */}
      {items.length === 0 && (
        <div className="p-6 bg-amber-50 border-2 border-amber-300 rounded-2xl space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-amber-950 text-sm">
                {prescription?.uploadStatus === 'FAILED'
                  ? (prescription.filePath
                    ? t('ছবি সেভ হয়েছে। স্ক্যানার এখন চালু নেই।', 'Image saved. The scanner is temporarily unavailable.')
                    : t('স্ক্যানার সাময়িকভাবে অনুপলব্ধ।', 'The scanner is temporarily unavailable.'))
                  : t('প্রেসক্রিপশন পড়া যায়নি', 'Could not read the prescription')}
              </h3>
              <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                {t("প্রেসক্রিপশন দেখে টেস্ট বা ওষুধ যোগ করুন।", "Add tests or medicines from your prescription.")}
              </p>
            </div>
          </div>
          {prescription?.uploadStatus === 'FAILED' && prescription.filePath && (
            <button type="button" className="care-toolbar-button" disabled={rescanning || saving} onClick={rescanSavedPhoto}>
              {rescanning ? t('স্ক্যান চলছে…', 'Scanning…') : t('সেভ করা ছবি আবার স্ক্যান করুন', 'Retry scan of saved image')}
            </button>
          )}
          <PrescriptionRescan key={id} onScanned={(newId) => navigate(`/prescriptions/${newId}/confirm`)} />
          <div className="pt-2 flex flex-wrap gap-2">
            <button
              onClick={() => {
                setNewItemType('DIAGNOSTIC_TEST');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl text-xs shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>{t("ডায়াগনস্টিক টেস্ট যোগ করুন", "Add a diagnostic test")}</span>
            </button>
            <button
              onClick={() => {
                setNewItemType('MEDICATION');
                setShowAddModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-bold rounded-xl text-xs shadow-xs"
            >
              <Pill className="w-4 h-4" />
              <span>{t("প্রেসক্রিপশনের ঔষধ যোগ করুন", "Add a medicine")}</span>
            </button>
          </div>
        </div>
      )}

      {rescanMessage && <p role="status" className="text-sm text-slate-700">{rescanMessage}</p>}

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium">
          {error}
        </div>
      )}

      {/* Prescription Document Context Card */}
      {prescription && (
        <div className="bg-slate-100/80 p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold">{t("চিকিৎসক ও প্রতিষ্ঠান", "Doctor and facility")}</span>
            <span className="font-bold text-slate-800">{displayLabel(t, prescription.doctorName) || t("চিকিৎসক (প্রেসক্রিপশন অনুযায়ী)", "Prescribing doctor")}</span>
            <span className="text-slate-500 ml-2">({displayLabel(t, prescription.clinicName) || t("হাসপাতাল / ক্লিনিক", "Hospital or clinic")})</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold">{t("ফাইল নাম", "File name")}</span>
            <span className="font-semibold text-slate-700">{prescription.fileName}</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-bold">{t("স্ট্যাটাস", "Status")}</span>
            <span className="bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded text-[10px]">
              {t("যাচাইাধীন (", "Pending review (")}{items.length}{" "}{t("টি আইটেম)", "items)")}
            </span>
          </div>
        </div>
      )}

      {/* Items List */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {orderedItems.map(({ item, idx }) => {
          const isMed = item.itemType === 'MEDICATION' || item.itemType === 'MEDICATION_NOTICE';
          const isFollowUp = item.itemType === 'FOLLOW_UP';
          const confirmed = item.status === 'CONFIRMED' || item.status === 'EDITED';
          const rejected = item.status === 'REJECTED';

          return (
            <div
              key={item.instructionId || idx}
              data-confirmed={isMed ? confirmed : undefined}
              data-rejected={isMed ? rejected : undefined}
              className={`min-w-0 rounded-2xl border p-5 transition-colors shadow-xs ${isMed ? '' : 'md:col-span-2'} ${
                isMed ? 'medication-state-card'
                : rejected
                  ? 'opacity-60 border-slate-200 bg-slate-50/50'
                  : item.isUncertain
                  ? 'bg-white border-amber-300 ring-1 ring-amber-200'
                  : 'bg-white border-slate-200 hover:border-teal-300'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                {!isMed && <div className="flex items-center gap-2 flex-wrap">
                  {/* Category Badge */}
                  <span
                    className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded flex items-center gap-1 ${
                      isMed
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : isFollowUp
                        ? 'bg-purple-100 text-purple-800 border border-purple-200'
                        : 'bg-teal-100 text-teal-800 border border-teal-200'
                    }`}
                  >
                    {isMed ? <Pill className="w-3 h-3" /> : isFollowUp ? <Stethoscope className="w-3 h-3" /> : <Microscope className="w-3 h-3" />}
                    <span>{isMed ? t("প্রেসক্রিপশনের ঔষধ", "Prescribed medicine") : isFollowUp ? t("ডাক্তারের ফলো-আপ", "Follow-up") : t("ডায়াগনস্টিক টেস্ট", "Diagnostic test")}</span>
                  </span>
                  {isMed && (
                    <span className="medication-state-order rounded-md px-2 py-0.5 text-xs font-semibold">
                      {rejected ? t('বাদ দেওয়া হয়েছে', 'Excluded')
                        : confirmed ? t('নিশ্চিত', 'Confirmed') : t('নিশ্চিত করা বাকি', 'Awaiting confirmation')}
                    </span>
                  )}

                </div>}

                {/* Status Action Buttons */}
                <div className="ml-auto flex items-center space-x-1.5 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => updateItemStatus(idx, 'CONFIRMED')}
                    aria-pressed={confirmed}
                    className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-extrabold transition-all active:translate-y-0.5 active:shadow-none ${
                      item.status === 'CONFIRMED' || item.status === 'EDITED'
                        ? 'border-emerald-500 bg-emerald-600 text-white shadow-[0_3px_0_#065f46]'
                        : 'border-teal-500 bg-teal-700 text-white shadow-[0_3px_0_#134e4a] hover:bg-teal-800'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t('নিশ্চিত করুন', 'Confirm')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateItemStatus(idx, 'REJECTED')}
                    aria-pressed={rejected}
                    className={`flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-extrabold transition-all active:translate-y-0.5 active:shadow-none ${
                      item.status === 'REJECTED'
                        ? 'border-red-500 bg-red-600 text-white shadow-[0_3px_0_#991b1b]'
                        : 'border-slate-400 bg-slate-100 text-slate-800 shadow-[0_3px_0_#64748b] hover:bg-slate-200'
                    }`}
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{t("বাতিল", "Cancel")}</span>
                  </button>
                </div>
              </div>

              {/* Name & Instructions Inputs */}
              <div className="space-y-3">
                <div className={isMed ? 'max-w-xs' : undefined}>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isMed ? t("ঔষধের নাম ও পাওয়ার:", "Medicine name and strength") : isFollowUp ? t("পরামর্শ / ফলো-আপ বিষয়:", "Follow-up details") : t("প্রেসক্রাইব করা টেস্টের নাম:", "Prescribed test name")}
                  </label>
                  <input
                    type="text"
                    value={item.editedName}
                    onChange={(e) => updateItemField(idx, 'editedName', e.target.value)}
                    disabled={item.status === 'REJECTED'}
                    className="w-full font-bold text-sm text-slate-900 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
                  />
                </div>

                <div className={isMed ? 'max-w-xs' : undefined}>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {isMed ? t('খাওয়ার নিয়ম ও সময়সূচি (ডোজ)', 'Dose and schedule') : t("প্রস্তুতি ও উপবাস সংক্রান্ত নিয়মাবলী:", "Preparation and fasting instructions")}
                  </label>
                  <input
                    type="text"
                    value={item.editedInstruction}
                    onChange={(e) => updateItemField(idx, 'editedInstruction', e.target.value)}
                    disabled={item.status === 'REJECTED'}
                    placeholder={isMed
                      ? t('সময় শনাক্ত হয়নি। প্রেসক্রিপশন দেখে লিখুন।', 'Schedule not detected. Enter it from the prescription.')
                      : t("যেমন: রাতে ৮-১০ ঘণ্টা ফাস্টিং, পানি খাওয়া যাবে...", "Enter any preparation instructions from the prescription")}
                    className="w-full text-sm text-slate-900 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white"
                  />
                </div>

                {isMed && (
                  <label className="inline-flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-700">
                    {t('ওষুধ কত দিন চলবে', 'Duration')}
                    <select value={item.durationDays ?? reminderSettings?.reviewedDuration(id, item.editedName) ?? ''}
                      onChange={(event) => updateItemField(idx, 'durationDays', event.target.value)}
                      disabled={saving || item.status === 'REJECTED'}
                      className="max-w-full rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm text-slate-900">
                      <option value="">{t('দিন বাছুন', 'Select days')}</option>
                      {Array.from({ length: 30 }, (_, index) => index + 1).map((days) => (
                        <option key={days} value={days}>
                          {t(`${days.toLocaleString(t("bn-BD", "en-BD"))} দিন`, `${days} ${days === 1 ? 'day' : 'days'}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

              </div>
            </div>
          );
        })}
      </div>

      {/* Manual Add Item Modal */}
      {showAddModal && (
        <div className="care-dialog-overlay fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div role="dialog" aria-modal="true" aria-labelledby="PrescriptionConfirmation-dialog-title" className="care-dialog-panel bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between mb-4">
              <h3 id="PrescriptionConfirmation-dialog-title" className="text-base font-bold text-slate-900 flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-teal-600" />
                <span>{t("নতুন টেস্ট বা প্রেসক্রিপশনের ঔষধ যোগ করুন", "Add a test or medicine")}</span>
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleManualAdd} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">{t("আইটেমের ধরন:", "Item type")}</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setNewItemType('DIAGNOSTIC_TEST')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold flex items-center justify-center gap-1.5 transition-all ${
                      newItemType === 'DIAGNOSTIC_TEST'
                        ? 'border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Microscope className="w-4 h-4 text-teal-600" />
                    <span>{t("ডায়াগনস্টিক টেস্ট", "Diagnostic test")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewItemType('MEDICATION')}
                    className={`py-2 px-3 rounded-xl border text-center font-bold flex items-center justify-center gap-1.5 transition-all ${
                      newItemType === 'MEDICATION'
                        ? 'border-teal-600 bg-teal-50 text-teal-800 ring-1 ring-teal-600'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Pill className="w-4 h-4 text-teal-600" />
                    <span>{t("প্রেসক্রিপশনের ঔষধ", "Prescribed medicine")}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {newItemType === 'MEDICATION' ? t("ঔষধের নাম ও স্ট্রেন্থ (যেমন: Tab. Seclo 20mg):", "Medicine name and strength (e.g. Tab. Seclo 20mg)") : t("টেস্টের নাম (যেমন: Fasting Blood Sugar):", "Test name (e.g. Fasting Blood Sugar)")}
                </label>
                <input
                  type="text"
                  required
                  placeholder={newItemType === 'MEDICATION' ? t("Tab. Napa 500mg বা Cap. Seclo 20mg", "Tab. Napa 500mg or Cap. Seclo 20mg") : "Fasting Blood Sugar (FBS)"}
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {newItemType === 'MEDICATION' ? t("খাওয়ার নিয়ম / ডোজ (যেমন: ১+০+১ খাবারের ৩০ মিনিট আগে):", "Dose and schedule") : t("প্রস্তুতি সংক্রান্ত নির্দেশনা (যদি থাকে):", "Preparation instructions (optional)")}
                </label>
                <input
                  type="text"
                  placeholder={newItemType === 'MEDICATION' ? t("১+০+১ খাবারের পর", "e.g. 1+0+1 after meals") : t("সকালে ৮-১০ ঘণ্টা খালি পেটে রক্ত দেওয়া", "Enter preparation instructions")}
                  value={newItemInstruction}
                  onChange={(e) => setNewItemInstruction(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">{t("সময় নির্ধারণ:", "Timing")}</label>
                <select
                  value={newItemTiming}
                  onChange={(e) => setNewItemTiming(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none"
                >
                  <option value="সকাল (নাস্তার আগে খালি পেটে)">{t("সকাল (নাস্তার আগে খালি পেটে)", "Morning, before breakfast")}</option>
                  <option value="সকাল (নাস্তার পর)">{t("সকাল (নাস্তার পর)", "Morning, after breakfast")}</option>
                  <option value="দুপুর (খাবারের পর)">{t("দুপুর (খাবারের পর)", "Afternoon, after lunch")}</option>
                  <option value="রাত (খাবারের আগে)">{t("রাত (খাবারের আগে)", "Evening, before dinner")}</option>
                  <option value="রাত (খাবারের পর)">{t("রাত (খাবারের পর)", "Evening, after dinner")}</option>
                  <option value="রাতে ঘুমানোর আগে">{t("রাতে ঘুমানোর আগে", "Bedtime")}</option>
                  <option value="সুবিধাজনক সময়ে">{t("সুবিধাজনক সময়ে", "Any convenient time")}</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-600 rounded-xl font-medium hover:bg-slate-50"
                >
                  {t("বাতিল", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={addingItem}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold flex items-center gap-1.5"
                >
                  <span>{addingItem ? t("যোগ হচ্ছে...", "Adding…") : t("যোগ করুন", "Add")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Sticky Action Bar */}
      <div className="sticky bottom-2 sm:bottom-4 bg-white/95 backdrop-blur p-4 rounded-2xl border border-slate-200 shadow-xl flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs">
          <span className="font-bold text-slate-800 block">
            {confirmedCount} / {items.length}{" "}{t("টি আইটেম নিশ্চিত করা হয়েছে", "items confirmed")}
          </span>
          <span className="text-slate-500">{t("শুধুমাত্র নিশ্চিতকৃত আইটেমগুলো কেয়ার প্ল্যানে অন্তর্ভুক্ত হবে।", "Only confirmed items are included in the care plan.")}</span>
        </div>

        <button
          onClick={handleConfirmAndProceed}
          disabled={saving || confirmedCount === 0}
          className="inline-flex items-center gap-2 px-6 py-3 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs shadow-md transition-all"
        >
          <span>{saving ? t("প্রক্রিয়াধীন...", "Saving…") : t("কেয়ার প্রেফারেন্স ও প্ল্যানে এগিয়ে যান", "Continue to care preferences and plans")}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
