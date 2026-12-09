import DisplayControls from '../components/DisplayControls';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import React, { useEffect, useRef, useState } from 'react';
import client from '../api/client';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, Key, User, AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';

let googleScript;
function loadGoogleSignIn() {
  if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
  googleScript ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve(window.google.accounts.id);
    script.onerror = () => {
      script.remove();
      googleScript = undefined;
      reject(new Error('Google sign-in unavailable'));
    };
    document.head.append(script);
  });
  return googleScript;
}

export default function LoginPage() {
  const { t, theme } = useDisplayPreferences();
  const { login, loginWithGoogle, takePendingSignIn } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  useEffect(() => {
    const credentials = takePendingSignIn();
    if (!credentials) return;
    setUsername(credentials.username);
    setPassword(credentials.password);
  }, [takePendingSignIn]);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const googleButton = useRef(null);
  const [googleUnavailable, setGoogleUnavailable] = useState(false);
  const googleLocale = t('bn', 'en');

  useEffect(() => {
    let active = true;
    const target = googleButton.current;
    async function renderGoogleButton() {
      try {
        const { clientId } = await client.get('/api/auth/google/config');
        if (!clientId || !active) return;
        const google = await loadGoogleSignIn();
        if (!active) return;
        google.initialize({
          client_id: clientId,
          callback: async ({ credential }) => {
            if (!active) return;
            setError('');
            try {
              const user = await loginWithGoogle(credential);
              if (active) navigate(user.role === 'ADMIN' ? '/admin' : '/dashboard', { replace: true });
            } catch (err) {
              if (active) setError(err.status === 409
                ? t('এই ইমেইলের অ্যাকাউন্টে আগের পদ্ধতিতে লগইন করুন।', 'Sign in to this email’s existing account using your original method.')
                : t('Google দিয়ে লগইন করা যায়নি।', 'Could not sign in with Google.'));
            }
          },
        });
        target.replaceChildren();
        google.renderButton(target, {
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          shape: 'pill',
          size: 'large',
          text: 'continue_with',
          locale: googleLocale,
          width: 240,
        });
        setGoogleUnavailable(false);
      } catch {
        if (active) setGoogleUnavailable(true);
      }
    }
    renderGoogleButton();
    return () => { active = false; target?.replaceChildren(); };
  }, [googleLocale, loginWithGoogle, navigate, t, theme]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      const role = String(user?.role || '').toUpperCase();
      if (role === 'ADMIN' || role === 'ROLE_ADMIN') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(t("ভুল ইউজারনেম বা পাসওয়ার্ড দেওয়া হয়েছে", "Check your username and password."));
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
      <div className="care-auth-card max-w-md w-full rounded-3xl border p-8 sm:p-10">
        {/* Top Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#0d9488] mx-auto flex items-center justify-center text-white font-extrabold text-2xl shadow-sm mb-4">
            C
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">{t("প্রবেশ করুন", "Sign in")}</h2>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t("ইউজারনেম বা ইমেইল", "Username or email")}</label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                className="w-full pl-11 pr-11 py-3 bg-[#eef2f6]/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
              />
              <User className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t("পাসওয়ার্ড", "Password")}</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-11 pr-4 py-3 bg-[#eef2f6]/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
              />
              <Key className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
              <button type="button" onClick={() => setShowPassword((visible) => !visible)}
                aria-label={t('পাসওয়ার্ড দেখান', 'Show password')} aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-600">
                {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3.5 bg-[#0d9488] hover:bg-[#0f766e] text-white font-semibold rounded-xl text-sm shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <ArrowRight className="w-4 h-4" />
            <span>{loading ? t("যাচাই করা হচ্ছে...", "Signing in…") : t("সাইন ইন করুন", "Sign in")}</span>
          </button>
        </form>
        <div ref={googleButton} className="mt-4 flex justify-center" />
        {googleUnavailable && <p className="text-center text-xs text-slate-600">{t('Google লগইন এখন পাওয়া যাচ্ছে না।', 'Google sign-in is currently unavailable.')}</p>}


        {/* Link to Register */}
        <p className="mt-8 text-center text-xs text-slate-500">
          {t("কোনো অ্যাকাউন্ট নেই?", "Need an account?")}{' '}
          <Link to="/register" className="text-[#0d9488] font-bold hover:underline">
            {t("নতুন অ্যাকাউন্ট তৈরি করুন", "Create an account")}
          </Link>
        </p>
      </div>
    </div>
  );
}
