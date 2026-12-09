import React from 'react';
import { Link } from 'react-router-dom';
import { Activity, Building2, CalendarCheck, FileText, Pill } from 'lucide-react';
import { useDisplayPreferences } from '../context/DisplayPreferences';
import DisplayControls from '../components/DisplayControls';
import HealthcareMascot from '../components/HealthcareMascot';

const shortcuts = [
  { title: ['ডায়াগনস্টিক সেন্টার', 'Diagnostic centers'], detail: ['ঢাকায় টেস্টের জায়গা খুঁজুন', 'Find a test center in Dhaka'], path: '/providers', icon: Building2, tone: 'teal' },
  { title: ['কেয়ার প্ল্যান', 'Care plans'], detail: ['বাজেট ও সময় অনুযায়ী পরিকল্পনা', 'Plan around your budget and time'], path: '/plans', icon: CalendarCheck, tone: 'blue' },
  { title: ['ওষুধের তালিকা', 'Medications'], detail: ['খাওয়ার নিয়ম ও অগ্রগতি দেখুন', 'View schedules and track doses'], path: '/medications', icon: Pill, tone: 'amber' },
];

export default function LandingPage() {
  const { t } = useDisplayPreferences();

  return (
    <div className="care-home min-h-screen flex flex-col">
      <header className="care-home-header">
        <nav className="care-home-nav" aria-label={t('প্রধান নেভিগেশন', 'Main navigation')}>
          <Link to="/" className="care-brand"><Activity aria-hidden="true" /> Curovia</Link>
          <div className="care-home-links">
            <DisplayControls />
            <div className="care-home-auth">
              <Link to="/login" className="care-login">{t('লগইন', 'Log in')}</Link>
            </div>
          </div>
        </nav>
      </header>

      <main className="care-home-content">
        <section className="care-hero" aria-labelledby="care-hero-title">
          <div className="care-hero-grid">
            <div className="care-hero-copy min-w-0">
              <h1 id="care-hero-title" className="care-hero-title">
                {t('আপনার স্বাস্থ্যসেবা', 'Your healthcare')} <span>{t('এক জায়গায়', 'in one place')}</span>
              </h1>
              <p className="care-hero-summary">{t('প্রেসক্রিপশন থেকে টেস্ট ও ওষুধের তালিকা দেখুন, খরচ তুলনা করুন।', 'Review tests and medicines from your prescription and compare costs.')}</p>
            </div>
            <div className="care-scene" aria-hidden="true">
              <div className="care-orbit" />
              <div className="care-pedestal" />
              <HealthcareMascot />
              <div className="care-orbit-system">
                <div className="care-orbit-rotor">
                  <div className="care-orbit-facing">
                    <div className="care-orbit-chip care-orbit-pill"><Pill size={24} /></div>
                  </div>
                </div>
                <div className="care-orbit-rotor care-orbit-second">
                  <div className="care-orbit-facing">
                    <div className="care-orbit-chip care-orbit-calendar"><CalendarCheck size={24} /></div>
                  </div>
                </div>
                <div className="care-orbit-rotor care-orbit-third">
                  <div className="care-orbit-facing">
                    <div className="care-orbit-chip care-orbit-prescription"><FileText size={24} /></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <nav className="care-shortcuts" aria-label={t('সরাসরি সেবা', 'Quick links')}>
          {shortcuts.map(({ title, detail, path, icon: Icon, tone }) => (
            <Link key={path} to={path} className="care-card care-shortcut">
              <span className={`care-shortcut-icon care-shortcut-${tone}`}><Icon size={21} aria-hidden="true" /></span>
              <span><strong>{t(...title)}</strong><small>{t(...detail)}</small></span>
            </Link>
          ))}
        </nav>
      </main>
    </div>
  );
}
