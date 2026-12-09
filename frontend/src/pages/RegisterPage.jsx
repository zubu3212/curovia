import DisplayControls from '../components/DisplayControls';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';

export default function RegisterPage() {
  const { t } = useDisplayPreferences();
  const { register } = useAuth();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    fullName: '',
    phone: '',
    role: 'PATIENT',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(formData);
      navigate('/login', { replace: true });
    } catch (err) {
      const message = err.message ?? '';
      if (message === 'Username is already taken!') {
        setError(t('এই ইউজারনেমটি আগে থেকেই ব্যবহার হচ্ছে। অন্য ইউজারনেম দিন বা লগইন করুন।', 'This username is already taken. Choose another username or sign in.'));
      } else if (message === 'Email is already registered!') {
        setError(t('এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। লগইন করুন বা অন্য ইমেইল দিন।', 'This email is already registered. Sign in or use a different email.'));
      } else {
        setError(t('অ্যাকাউন্ট তৈরি করা যায়নি।', 'Could not create the account.'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="care-auth min-h-screen flex items-center justify-center p-4 selection:bg-teal-500 selection:text-white">
      <Link to="/" className="care-toolbar-button absolute top-4 left-4">
        <ArrowLeft size={16} aria-hidden="true" />
        {t('হোমে ফিরুন', 'Back to home')}
      </Link>
      <div className="display-auth-controls"><DisplayControls /></div>
      <div className="care-auth-card max-w-md w-full rounded-3xl border p-8 sm:p-10 my-8">
        {/* Top Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#0d9488] mx-auto flex items-center justify-center text-white font-extrabold text-2xl shadow-sm mb-4">
            C
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{t("অ্যাকাউন্ট খুলুন", "Create an account")}</h2>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t("পূর্ণ নাম", "Full name")}</label>
            <input
              type="text"
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleChange}
              placeholder={t("যেমন: রহিম আহমেদ", "e.g. Rahim Ahmed")}
              className="w-full px-4 py-3 bg-[#eef2f6]/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t("ইউজারনেম", "Username")}</label>
            <input
              type="text"
              name="username"
              required
              value={formData.username}
              onChange={handleChange}
              placeholder="username"
              className="w-full px-4 py-3 bg-[#eef2f6]/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
            />
          </div>


          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t("মোবাইল নম্বর", "Phone number")}</label>
            <input
              type="text"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+8801711223344"
              className="w-full px-4 py-3 bg-[#eef2f6]/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t("পাসওয়ার্ড", "Password")}</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                name="password"
                required
                minLength={6}
                value={formData.password}
                onChange={handleChange}
                className="w-full pl-4 pr-11 py-3 bg-[#eef2f6]/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
              />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)}
                aria-label={t('পাসওয়ার্ড দেখান', 'Show password')} aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-600">
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t("ব্যবহারকারীর ভূমিকা / রোল", "Account role")}</label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="w-full px-4 py-3 bg-[#eef2f6]/70 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
            >
              <option value="PATIENT">{t("রোগী (প্রেসক্রিপশন আপলোড ও প্ল্যান পরিচালনা)", "Patient (upload prescriptions and manage plans)")}</option>
              <option value="FAMILY_MEMBER">{t("পরিবারের সদস্য (টাস্ক দেখা ও আপডেট)", "Family member (view and update tasks)")}</option>
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#0d9488] hover:bg-[#0f766e] text-white font-semibold rounded-xl text-sm shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? t("অ্যাকাউন্ট তৈরি হচ্ছে...", "Creating account…") : t("নিবন্ধন সম্পন্ন করুন", "Create account")}</span>
            </button>
          </div>
        </form>

        <p className="mt-8 text-center text-xs text-slate-500">
          {t("ইতিমধ্যে অ্যাকাউন্ট আছে?", "Already have an account?")}{' '}
          <Link to="/login" className="text-[#0d9488] font-bold hover:underline">
            {t("সাইন ইন করুন", "Sign in")}
          </Link>
        </p>
      </div>
    </div>
  );
}
