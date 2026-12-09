import React, { createContext, useContext, useLayoutEffect, useState } from 'react';

const DisplayContext = createContext(null);
const STORAGE_KEY = 'curovia_display';

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return {
      language: saved?.language === 'en' ? 'en' : 'bn',
      theme: saved?.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { language: 'bn', theme: 'light' };
  }
}

export function DisplayPreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(readPreferences);
  const { language, theme } = preferences;

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // The current selection still works when browser storage is unavailable.
    }
  }, [preferences, language, theme]);

  const setLanguage = (value) => setPreferences((previous) => ({ ...previous, language: value }));
  const setTheme = (value) => setPreferences((previous) => ({ ...previous, theme: value }));
  const t = (bangla, english) => language === 'en' ? english : bangla;

  return (
    <DisplayContext.Provider value={{ language, theme, setLanguage, setTheme, t }}>
      {children}
    </DisplayContext.Provider>
  );
}

export const useDisplayPreferences = () => useContext(DisplayContext);
