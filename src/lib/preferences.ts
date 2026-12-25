import { useEffect, useState } from 'react';
import type { Locale } from '../data/portfolio';
import {
  LOCALE_COOKIE_NAME,
  buildLocaleCookie,
  isLocale,
  parseLocaleCookie,
} from './locale';

export type ThemeMode = 'dark' | 'light';

interface PreferencesState {
  locale: Locale;
  theme: ThemeMode;
}

const THEME_KEY = 'rashqa_theme';
const EVENT_NAME = 'rashqa:preferences';

export function readPreferences(): PreferencesState {
  if (typeof window === 'undefined') {
    return { locale: 'en', theme: 'light' };
  }

  const cookieLocale =
    typeof document !== 'undefined' ? parseLocaleCookie(document.cookie) : null;
  const savedLocale = window.localStorage.getItem(LOCALE_COOKIE_NAME);
  const htmlLang =
    typeof document !== 'undefined' ? document.documentElement.lang : undefined;
  const savedTheme = window.localStorage.getItem(THEME_KEY);

  let locale: Locale = 'en';
  if (cookieLocale !== null) {
    locale = cookieLocale;
  } else if (isLocale(savedLocale)) {
    locale = savedLocale;
  } else if (isLocale(htmlLang)) {
    locale = htmlLang;
  }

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

  window.localStorage.setItem(LOCALE_COOKIE_NAME, merged.locale);
  window.localStorage.setItem(THEME_KEY, merged.theme);
  if (next.locale !== undefined || !parseLocaleCookie(document.cookie)) {
    document.cookie = buildLocaleCookie(merged.locale);
  }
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
  const [state, setState] = useState<PreferencesState>({ locale: 'en', theme: 'light' });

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
