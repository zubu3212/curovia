import React from 'react';
import { Languages, Moon, Sun } from 'lucide-react';
import { useDisplayPreferences } from '../context/DisplayPreferences';

export default function DisplayControls() {
  const { language, setLanguage, theme, setTheme, t } = useDisplayPreferences();
  const dark = theme === 'dark';
  const languageLabel = language === 'bn' ? 'English' : 'বাংলা';
  const themeLabel = dark ? t('লাইট মোড', 'Light mode') : t('ডার্ক মোড', 'Dark mode');

  return (
    <div className="display-controls" aria-label={t('ভাষা ও থিম', 'Language and theme')}>
      <button type="button" className="display-language" title={languageLabel} aria-label={languageLabel}
        onClick={() => setLanguage(language === 'bn' ? 'en' : 'bn')}>
        <Languages size={16} aria-hidden="true" />
        <span>{languageLabel}</span>
      </button>
      <button type="button" className="display-theme" title={themeLabel} aria-label={themeLabel}
        onClick={() => setTheme(dark ? 'light' : 'dark')}>
        {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}
