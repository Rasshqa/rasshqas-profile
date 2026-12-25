import { useEffect, useState } from 'react';
import type { Locale } from '../data/portfolio';

export type ThemeMode = 'dark' | 'light';

interface PreferencesState {
  locale: Locale;
  theme: ThemeMode;
}

const LOCALE_KEY = 'rashqa_locale';
const THEME_KEY = 'rashqa_theme';
const EVENT_NAME = 'rashqa:preferences';

export function readPreferences(): PreferencesState {
  if (typeof window === 'undefined') {
    return { locale: 'id', theme: 'light' };
  }

  const savedLocale = window.localStorage.getItem(LOCALE_KEY);
  const savedTheme = window.localStorage.getItem(THEME_KEY);

  const locale: Locale = savedLocale === 'en' ? 'en' : 'id';
  const theme: ThemeMode = savedTheme === 'dark' ? 'dark' : 'light';

  return { locale, theme };
}

export function applyPreferences(next: Partial<PreferencesState>) {
  if (typeof window === 'undefined') return;
  const current = readPreferences();
  const merged: PreferencesState = {
    locale: next.locale ?? current.locale,
    theme: next.theme ?? current.theme,
  };

  window.localStorage.setItem(LOCALE_KEY, merged.locale);
  window.localStorage.setItem(THEME_KEY, merged.theme);
  document.documentElement.dataset.theme = merged.theme;
  document.documentElement.lang = merged.locale;

  window.dispatchEvent(new CustomEvent<PreferencesState>(EVENT_NAME, { detail: merged }));
}

export function usePreferences(): PreferencesState & {
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleLocale: () => void;
} {
  const [state, setState] = useState<PreferencesState>({ locale: 'id', theme: 'light' });

  useEffect(() => {
    setState(readPreferences());

    const handleUpdate = (event: Event) => {
      const custom = event as CustomEvent<PreferencesState>;
      if (custom.detail) {
        setState(custom.detail);
      } else {
        setState(readPreferences());
      }
    };

    window.addEventListener(EVENT_NAME, handleUpdate);
    return () => window.removeEventListener(EVENT_NAME, handleUpdate);
  }, []);

  return {
    ...state,
    setLocale: (locale) => applyPreferences({ locale }),
    setTheme: (theme) => applyPreferences({ theme }),
    toggleTheme: () => applyPreferences({ theme: state.theme === 'dark' ? 'light' : 'dark' }),
    toggleLocale: () => applyPreferences({ locale: state.locale === 'id' ? 'en' : 'id' }),
  };
}
