import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Activity, MessageSquare, Menu } from 'lucide-react';
import DisplayControls from '../DisplayControls';
import { useDisplayPreferences } from '../../context/DisplayPreferences';

export default function Navbar({ sidebarOpen, desktopSidebarOpen, onToggleSidebar,
  onToggleDesktopSidebar, onOpenAssistant }) {
  const { user, role, isAuthenticated, profilePhoto } = useAuth();
  const { t } = useDisplayPreferences();

  const roleLabel = (r) => {
    if (r === 'ADMIN') return t('অ্যাডমিন', 'Admin');
    if (r === 'FAMILY_MEMBER') return t('পারিবারিক সদস্য', 'Family member');
    return t('রোগী', 'Patient');
  };

  const menuLabel = (open) => open ? t('সাইডবার লুকান', 'Hide sidebar') : t('সাইডবার দেখান', 'Show sidebar');
  const profileLabel = t('আমার প্রোফাইল', 'My profile');
  const userName = user?.fullName || user?.username || roleLabel(role);
  const navigationButtons = (
    <>
      <button id="care-sidebar-toggle-mobile" type="button" onClick={onToggleSidebar} aria-label={menuLabel(sidebarOpen)} title={menuLabel(sidebarOpen)}
        aria-controls="care-sidebar" aria-expanded={sidebarOpen} className="care-toolbar-button lg:hidden">
        <Menu size={19} aria-hidden="true" />
      </button>
      <button id="care-sidebar-toggle-desktop" type="button" onClick={onToggleDesktopSidebar} aria-label={menuLabel(desktopSidebarOpen)} title={menuLabel(desktopSidebarOpen)}
        aria-controls="care-sidebar" aria-expanded={desktopSidebarOpen} className="care-toolbar-button hidden lg:inline-flex">
        <Menu size={19} aria-hidden="true" />
      </button>
    </>
  );
  return (
    <header className="care-toolbar sticky top-0 z-40 border-b border-slate-200">
      <div className="care-toolbar-content px-4 sm:px-6 lg:px-8">
        <div className="care-toolbar-start flex items-center space-x-3">
          {navigationButtons}
          <Link to="/" className="care-brand" aria-label="Curovia"><Activity aria-hidden="true" /><span className="care-brand-name">Curovia</span></Link>
        </div>
        <div className="care-toolbar-actions">
          {isAuthenticated ? (
            <>
              {/* Bangla Assistant Launch Button */}
              <button
                onClick={onOpenAssistant}
                aria-label={t('বাংলা সহকারী', 'Bangla assistant')}
                className="care-assistant-launch flex items-center space-x-1.5 px-3 py-1.5 bg-[#f0fdfa] hover:bg-[#ccfbf1] text-[#0f766e] border border-teal-200 rounded-xl text-xs font-semibold shadow-xs transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5 text-[#0d9488]" />
                <span className="font-bangla font-bold">{t('বাংলা সহকারী', 'Bangla assistant')}</span>
              </button>

              <DisplayControls />
              <Link to="/profile" className="care-profile-link" title={profileLabel} aria-label={`${userName} · ${profileLabel}`}>
                <div className="w-8 h-8 shrink-0 overflow-hidden rounded-full bg-teal-100 text-[#0f766e] flex items-center justify-center font-bold text-xs uppercase">
                  {profilePhoto ? <img src={profilePhoto} alt="" className="h-full w-full object-cover" /> : userName.charAt(0)}
                </div>
                <div className="hidden md:block min-w-0 text-left text-xs leading-tight">
                  <div className="truncate font-semibold text-slate-800">{userName}</div>
                  <div className="text-[10px] text-teal-600 font-medium">{roleLabel(role)}</div>
                </div>
              </Link>
            </>
          ) : (
            <div className="flex items-center space-x-2">
              <Link
                to="/login"
                className="text-xs font-semibold text-slate-700 hover:text-teal-700 px-3 py-1.5 rounded-lg"
              >
                {t('প্রবেশ করুন', 'Sign in')}
              </Link>
              <Link
                to="/register"
                className="text-xs font-semibold bg-[#0d9488] hover:bg-[#0f766e] text-white px-3.5 py-1.5 rounded-lg shadow-sm"
              >
                {t('নিবন্ধন করুন', 'Sign up')}
              </Link>
            </div>
          )}
          {!isAuthenticated && <DisplayControls />}
        </div>
      </div>
    </header>
  );
}
