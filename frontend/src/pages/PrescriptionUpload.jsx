import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../api/client';
import PrescriptionRescan from '../components/PrescriptionRescan';
import {
  Upload,
  FileText,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  FileUp,
} from 'lucide-react';

export default function PrescriptionUpload() {
  const { t } = useDisplayPreferences();
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [stage, setStage] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!file) {
      setError(t("প্রেসক্রিপশনের ছবি বা পিডিএফ বেছে নিন।", "Choose a prescription image or PDF."));
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      setError(t("ফাইলটি ২০ এমবির চেয়ে বড়। ছোট একটি ফাইল নির্বাচন করুন।", "Choose a file smaller than 20 MB."));
      return;
    }

    setError('');
    setUploading(true);
    setStage(t("অপটিক্যাল ক্যারেক্টার রিকগনিশন (OCR) দিয়ে প্রেসক্রিপশন স্ক্যান করা হচ্ছে...", "Reading your prescription…"));

    const formData = new FormData();
    formData.append('file', file);

    const progressTimer = setTimeout(
      () => setStage(t("প্রেসক্রিপশন থেকে প্রকৃত টেস্ট ও ঔষধ শনাক্ত করা হচ্ছে...", "Looking for tests and medicines…")),
      1200
    );

    try {
      const res = await client.post('/api/prescriptions/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (!res.success || !res.data?.id) {
        throw new Error(res.message);
      }
      navigate(`/prescriptions/${res.data.id}/confirm`);
    } catch (err) {
      if (err.status === 503) {
        setError(t('প্রেসক্রিপশন স্ক্যান সার্ভিস এখন প্রস্তুত নয়। পরে আবার চেষ্টা করুন।', 'The prescription scanner is temporarily unavailable. Try again later.'));
      } else if (err.status === 413) {
        setError(t("ফাইলটি ২০ এমবির চেয়ে বড়। ছোট একটি ফাইল নির্বাচন করুন।", "Choose a file smaller than 20 MB."));
      } else if (err.status === 401 || err.status === 403) {
        setError(t("প্রেসক্রিপশন আপলোড করতে আবার প্রবেশ করুন।", "Sign in again to upload a prescription."));
      } else {
        setError(t("প্রেসক্রিপশন আপলোড করা যায়নি। আবার চেষ্টা করুন।", "Could not upload the prescription. Try again."));
      }
    } finally {
      clearTimeout(progressTimer);
      setStage('');
      setUploading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{t("প্রেসক্রিপশন আপলোড", "Upload prescription")}</h1>
      </div>

      {/* Safety Notice Banner */}
      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-950 text-sm font-medium flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
        <div>
          {t("ছবি অস্পষ্ট হলে পরের ধাপে তথ্য হাতে যোগ করতে পারবেন।", "If the scan is unclear, add details on the review screen.")}
        </div>
      </div>

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Upload Box */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-8 shadow-xs">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Dropzone */}
          <div
            className={`border-2 border-dashed rounded-3xl p-8 text-center transition-all ${
              file ? 'border-teal-500 bg-teal-50/20' : 'border-slate-300 hover:border-teal-400 bg-slate-50/50'
            }`}
          >
            <input
              type="file"
              id="prescription-file"
              accept="image/*,.pdf,.txt"
              onChange={handleFileChange}
              className="hidden"
              disabled={uploading}
            />

            <label htmlFor="prescription-file" className="cursor-pointer flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 shadow-xs">
                {file ? <CheckCircle2 className="w-8 h-8 text-teal-600" /> : <Upload className="w-8 h-8 text-[#0d9488]" />}
              </div>

              {file ? (
                <div>
                  <span className="font-bold text-slate-800 text-sm block">{file.name}</span>
                  <span className="text-xs text-slate-400 mt-1 block">
                    {(file.size / 1024).toFixed(1)}{" "}{t("KB • ফাইল সফলভাবে নির্বাচিত হয়েছে", "KB · File selected")}
                  </span>
                  <span className="mt-3 inline-block text-xs font-bold text-teal-700 hover:underline">
                    {t("ফাইল পরিবর্তন করতে এখানে ক্লিক করুন", "Click to choose a different file")}
                  </span>
                </div>
              ) : (
                <div>
                  <span className="font-bold text-slate-800 text-sm block">
                    {t("ছবি বা PDF নির্বাচন করুন", "Choose an image or PDF")}
                  </span>
                  <span className="text-xs text-slate-400 mt-1 block">
                    {t("সর্বোচ্চ ২০ এমবি", "Up to 20 MB")}
                  </span>
                  <span className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors">
                    <FileUp className="w-4 h-4" />
                    <span>{t("ডিভাইস থেকে ফাইল ব্রাউজ করুন", "Browse files")}</span>
                  </span>
                </div>
              )}
            </label>
            <div className="mt-3 flex justify-center">
              <PrescriptionRescan disabled={uploading} onPhotoSelected={(photo) => {
                setFile(photo);
                setError('');
              }} />
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={uploading || !file}
              className="w-full py-3.5 bg-[#0d9488] hover:bg-[#0f766e] text-white font-bold rounded-xl text-xs shadow-sm transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {uploading ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin text-teal-200" />
                  <span>{stage}</span>
                </>
              ) : (
                <>
                  <span>{t("স্ক্যান করুন", "Scan")}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
