import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState, useEffect } from 'react';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import {
  User,
  Heart,
  MapPin,
  Phone,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  Save,
  Camera,
} from 'lucide-react';

const acceptedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'];

async function prepareProfilePhoto(file) {
  const source = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = source;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    const size = Math.min(image.naturalWidth, image.naturalHeight);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, 256, 256);
    context.drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2,
      size, size, 0, 0, 256, 256);
    return canvas.toDataURL('image/jpeg', .85);
  } finally {
    URL.revokeObjectURL(source);
  }
}

export default function PatientProfile() {
  const { t } = useDisplayPreferences();
  const { user, profilePhoto, updateProfilePhoto, updateDisplayName, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };
  const [fullName, setFullName] = useState(user?.fullName || user?.username || '');
  const [profile, setProfile] = useState({});
  const [loading, setLoading] = useState(true);
  const [profileLoadFailed, setProfileLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  const savePhoto = async (file) => {
    setPhotoError('');
    if (file && (!acceptedPhotoTypes.includes(file.type) || file.size > 5 * 1024 * 1024)) {
      setPhotoError(t('৫ এমবির মধ্যে JPG, PNG বা WebP ছবি দিন।', 'Choose a JPG, PNG, or WebP image no larger than 5 MB.'));
      return;
    }
    setSavingPhoto(true);
    try {
      await updateProfilePhoto(file ? await prepareProfilePhoto(file) : null);
    } catch {
      setPhotoError(t('ছবি সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।', 'Could not save the photo. Try again.'));
    } finally {
      setSavingPhoto(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setProfileLoadFailed(false);
      const res = await client.get('/api/profile');
      if (!res.success || !res.data) throw new Error('Profile unavailable');
      setProfile(res.data);
    } catch (e) {
      setProfileLoadFailed(true);
      console.error('Failed to load profile', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (loading || profileLoadFailed || saving) return;
    setSaving(true);
    setSaveSuccess(false);
    try {
      const name = fullName.trim();
      if (!name) return;
      const res = await client.put('/api/profile', { ...profile, fullName: name });
      if (res.success) {
        setFullName(name);
        updateDisplayName(name);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (e) {
      alert(t("প্রোফাইল তথ্য আপডেট করতে সমস্যা হয়েছে", "Could not update your profile."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900">{t("আমার প্রোফাইল", "My profile")}</h1>
        <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-xl border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
          <LogOut size={16} aria-hidden="true" />
          {t('লগআউট', 'Log out')}
        </button>
      </div>

      {saveSuccess && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{t("প্রোফাইলের তথ্য সফলভাবে সংরক্ষিত হয়েছে!", "Profile saved.")}</span>
        </div>
      )}

      {/* Profile Form */}
      {loading && <p role="status">{t('প্রোফাইল লোড হচ্ছে…', 'Loading profile…')}</p>}
      {profileLoadFailed && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
          <span>{t('প্রোফাইল লোড করা যায়নি।', 'Could not load your profile.')}</span>
          <button type="button" onClick={fetchProfile} className="font-semibold text-teal-700 underline">
            {t('আবার চেষ্টা করুন', 'Try again')}
          </button>
        </div>
      )}
      {!loading && !profileLoadFailed && <form onSubmit={handleSave} className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="care-profile-summary flex flex-wrap items-center gap-4 rounded-2xl border p-4 sm:p-5">
          <div className="care-profile-avatar w-16 h-16 shrink-0 overflow-hidden rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center font-extrabold text-xl">
            {profilePhoto ? <img src={profilePhoto} alt={t('প্রোফাইল ছবি', 'Profile photo')} className="h-full w-full object-cover" />
              : (user?.fullName || user?.username || 'P').charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-slate-900 text-base">{user?.fullName || user?.username}</h3>
            <span className="break-all text-sm text-slate-500">{user?.email}</span>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-800 focus-within:ring-2 focus-within:ring-teal-600">
                <Camera size={16} aria-hidden="true" />
                {savingPhoto ? t('সেভ হচ্ছে…', 'Saving…')
                  : profilePhoto ? t('ছবি বদলান', 'Change photo') : t('ছবি যোগ করুন', 'Add photo')}
                <input type="file" className="sr-only" accept={acceptedPhotoTypes.join(',')} disabled={savingPhoto}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = '';
                    if (file) void savePhoto(file);
                  }} />
              </label>
              {profilePhoto && (
                <button type="button" disabled={savingPhoto} onClick={() => savePhoto(null)}
                  className="rounded-lg px-2 py-1.5 text-sm font-semibold text-red-700 hover:underline">
                  {t('ছবি সরান', 'Remove photo')}
                </button>
              )}
            </div>
            {photoError && <p role="alert" className="mt-2 text-sm text-red-700">{photoError}</p>}
          </div>
        </div>

        <label className="block space-y-1.5 text-xs font-semibold text-slate-700">
          <span>{t('পুরো নাম', 'Full name')}</span>
          <input required maxLength={100} autoComplete="name" value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm" />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t("জন্মতারিখ", "Date of birth")}</label>
            <input
              type="date"
              value={profile.dateOfBirth || ''}
              onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t("লিঙ্গ", "Gender")}</label>
            <select
              value={profile.gender || 'MALE'}
              onChange={(e) => setProfile({ ...profile, gender: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="MALE">{t("পুরুষ", "Male")}</option>
              <option value="FEMALE">{t("মহিলা", "Female")}</option>
              <option value="OTHER">{t("অন্যান্য (Other)", "Other")}</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t("রক্তের গ্রুপ", "Blood group")}</label>
            <select
              value={profile.bloodGroup || 'B+'}
              onChange={(e) => setProfile({ ...profile, bloodGroup: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="A+">{t("A পজিটিভ (A+)", "A positive (A+)")}</option>
              <option value="A-">{t("A নেগেটিভ (A-)", "A negative (A−)")}</option>
              <option value="B+">{t("B পজিটিভ (B+)", "B positive (B+)")}</option>
              <option value="B-">{t("B নেগেটিভ (B-)", "B negative (B−)")}</option>
              <option value="O+">{t("O পজিটিভ (O+)", "O positive (O+)")}</option>
              <option value="O-">{t("O নেগেটিভ (O-)", "O negative (O−)")}</option>
              <option value="AB+">{t("AB পজিটিভ (AB+)", "AB positive (AB+)")}</option>
              <option value="AB-">{t("AB নেগেটিভ (AB-)", "AB negative (AB−)")}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t("পছন্দের স্বাস্থ্যসেবা এলাকা", "Preferred area")}</label>
            <select
              value={profile.preferredArea || 'Dhanmondi'}
              onChange={(e) => setProfile({ ...profile, preferredArea: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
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
          <label className="block text-xs font-semibold text-slate-700 mb-1">{t("বর্তমান ঠিকানা", "Current address")}</label>
          <input
            type="text"
            value={profile.address || ''}
            onChange={(e) => setProfile({ ...profile, address: e.target.value })}
            placeholder={t("বাড়ি, রাস্তা, এলাকা...", "Street, road, area…")}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t("জরুরি যোগাযোগের ব্যক্তি", "Emergency contact")}</label>
            <input
              type="text"
              value={profile.emergencyContactName || ''}
              onChange={(e) => setProfile({ ...profile, emergencyContactName: e.target.value })}
              placeholder={t("যেমন: ফাতিমা আহমেদ (মেয়ে)", "e.g. Fatima Ahmed (daughter)")}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{t("জরুরি যোগাযোগের ফোন নম্বর", "Emergency contact number")}</label>
            <input
              type="text"
              value={profile.emergencyContactPhone || ''}
              onChange={(e) => setProfile({ ...profile, emergencyContactPhone: e.target.value })}
              placeholder="+8801811223344"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-xl text-xs shadow-md transition-all flex items-center justify-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? t("সংরক্ষণ হচ্ছে...", "Saving…") : t("প্রোফাইল পরিবর্তন সংরক্ষণ করুন", "Save profile")}</span>
          </button>
        </div>
      </form>}

    </div>
  );
}
