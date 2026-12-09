import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Building2, CalendarCheck, CheckSquare, ChevronDown, ClipboardPlus, DollarSign,
  History, Layers, LayoutDashboard, LogOut, PanelLeftClose, Pill, Sliders, UserCheck, Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useDisplayPreferences } from '../../context/DisplayPreferences';

const links = {
  '/dashboard': ['ড্যাশবোর্ড', 'Dashboard', LayoutDashboard],
  '/prescriptions/upload': ['প্রেসক্রিপশন আপলোড', 'Upload prescription', ClipboardPlus],
  '/medications': ['ওষুধের তালিকা', 'Medications', Pill],
  '/preferences': ['বাজেট ও পছন্দ', 'Budget and preferences', Sliders],
  '/plans': ['কেয়ার প্ল্যান', 'Care plans', CalendarCheck],
  '/tasks': ['টেস্টের অগ্রগতি', 'Test progress', CheckSquare],
  '/plans/history': ['প্ল্যানের ইতিহাস', 'Plan history', History],
  '/providers': ['ডায়াগনস্টিক সেন্টার', 'Diagnostic centers', Building2],
  '/prices': ['খরচ তুলনা', 'Compare costs', DollarSign],
  '/family': ['পরিবারের সাথে শেয়ার', 'Family sharing', Users],
  '/profile': ['আমার প্রোফাইল', 'My profile', UserCheck],
  '/admin': ['অ্যাডমিন ড্যাশবোর্ড', 'Admin dashboard', LayoutDashboard],
  '/admin/providers': ['সেন্টার ব্যবস্থাপনা', 'Manage centers', Building2],
  '/admin/services': ['টেস্ট ব্যবস্থাপনা', 'Manage tests', Layers],
  '/admin/prices': ['মূল্য ব্যবস্থাপনা', 'Manage prices', DollarSign],
};

const navigation = {
  PATIENT: {
    title: ['রোগীর পোর্টাল', 'Patient portal'],
    home: '/dashboard',
    upload: true,
    groups: [
      { title: ['আমার চিকিৎসা', 'My care'], paths: ['/medications', '/plans', '/tasks', '/plans/history'] },
      { title: ['টেস্টের খরচ ও কেন্দ্র', 'Costs and centers'], paths: ['/preferences', '/providers', '/prices'] },
      { title: ['অ্যাকাউন্ট', 'Account'], paths: ['/family', '/profile'] },
    ],
  },
  FAMILY_MEMBER: {
    title: ['পারিবারিক পোর্টাল', 'Family portal'],
    home: '/family',
    homeLabel: ['শেয়ার করা প্ল্যান', 'Shared plans'],
    groups: [
      { title: ['চিকিৎসার অগ্রগতি', 'Care progress'], paths: ['/tasks', '/medications'] },
      { title: ['টেস্টের খরচ ও কেন্দ্র', 'Costs and centers'], paths: ['/providers', '/prices'] },
    ],
  },
  ADMIN: {
    title: ['অ্যাডমিন পোর্টাল', 'Admin portal'],
    home: '/admin',
    groups: [
      { title: ['ক্যাটালগ', 'Catalog'], paths: ['/admin/providers', '/admin/services', '/admin/prices'] },
      { title: ['চিকিৎসা', 'Care'], paths: ['/providers', '/plans'] },
    ],
  },
};

export default function Sidebar({ isOpen, onClose, onHide }) {
  const { t } = useDisplayPreferences();
  const { role, logout } = useAuth();
  const navigate = useNavigate();
  const menu = navigation[role] ?? navigation.PATIENT;

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  const renderLink = (path, label) => {
    const [bangla, english, Icon] = links[path];
    return (
      <NavLink key={path} to={path} end onClick={onClose} className="care-rail-link">
        <span className="care-rail-icon"><Icon size={17} aria-hidden="true" /></span>
        <span className="care-rail-label">{label ? t(...label) : t(bangla, english)}</span>
      </NavLink>
    );
  };

  return (
    <>
      {isOpen && (
        <div onClick={onClose} className="care-sidebar-backdrop fixed inset-x-0 bottom-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden" />
      )}
      <aside id="care-sidebar" data-mobile-open={isOpen} className="care-sidebar fixed bottom-0 left-0 z-40 w-64 border-r flex flex-col">
        <nav className="care-rail-scroll" aria-label={t(...menu.title)}>
          {[
            { title: menu.title, paths: menu.upload ? [menu.home, '/prescriptions/upload'] : [menu.home] },
            ...menu.groups,
          ].map(({ title, paths }) => (
            <details key={title[1]} name="care-navigation" className="care-rail-disclosure care-rail-group">
              <summary className="care-rail-summary">
                <span>{t(...title)}</span>
                <ChevronDown size={16} className="care-rail-chevron" aria-hidden="true" />
              </summary>
              <div className="care-rail-track">
                {paths.map((path) => renderLink(path, path === menu.home ? menu.homeLabel : undefined))}
              </div>
            </details>
          ))}
        </nav>
        <div className="care-rail-footer">
          <button type="button" onClick={handleLogout} className="care-toolbar-button care-logout">
            <LogOut size={17} aria-hidden="true" /> {t('লগআউট', 'Sign out')}
          </button>
          <button type="button" onClick={onHide} className="care-rail-hide"
            aria-label={t('সাইডবার লুকান', 'Hide sidebar')} title={t('সাইডবার লুকান', 'Hide sidebar')}>
            <PanelLeftClose size={17} aria-hidden="true" />
          </button>
        </div>
      </aside>
    </>
  );
}
