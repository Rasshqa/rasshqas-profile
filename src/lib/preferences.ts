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

export interface ThemeSpreadOrigin {
  x: number;
  y: number;
}

export function toggleThemeWithSpread(origin?: ThemeSpreadOrigin): void {
  if (typeof window === 'undefined') return;
  const current = readPreferences();
  const nextTheme: ThemeMode = current.theme === 'dark' ? 'light' : 'dark';

  const prefersReduced =
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  if (prefersReduced) {
    applyPreferences({ theme: nextTheme });
    return;
  }

  const x =
    origin && Number.isFinite(origin.x) ? origin.x : window.innerWidth - 64;
  const y = origin && Number.isFinite(origin.y) ? origin.y : 32;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => {
      ready: Promise<void>;
      finished: Promise<void>;
    };
  };

  if (typeof docWithVT.startViewTransition === 'function') {
    const root = document.documentElement;
    root.classList.add('theme-spread-active');
    const transition = docWithVT.startViewTransition(() => {
      applyPreferences({ theme: nextTheme });
    });

    transition.ready
      .then(() => {
        root.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${endRadius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 540,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            pseudoElement: '::view-transition-new(root)',
          },
        );
      })
      .catch(() => {});

    transition.finished
      .finally(() => {
        root.classList.remove('theme-spread-active');
      })
      .catch(() => {});
    return;
  }

  // Fallback circular spread overlay for browsers without View Transitions API
  const overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.position = 'fixed';
  overlay.style.inset = '0';
  overlay.style.pointerEvents = 'none';
  overlay.style.zIndex = '200';
  overlay.style.backgroundColor = nextTheme === 'light' ? '#dfdec9' : '#0b0d0c';
  overlay.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  document.body.appendChild(overlay);

  const anim = overlay.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)`, opacity: 0.96 },
      { clipPath: `circle(${endRadius}px at ${x}px ${y}px)`, opacity: 0.96 },
      { clipPath: `circle(${endRadius}px at ${x}px ${y}px)`, opacity: 0 },
    ],
    {
      duration: 560,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
  );

  window.setTimeout(() => {
    applyPreferences({ theme: nextTheme });
  }, 180);

  anim.onfinish = () => overlay.remove();
  anim.oncancel = () => overlay.remove();
}

export function usePreferences(): PreferencesState & {
  setLocale: (locale: Locale) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: (origin?: ThemeSpreadOrigin) => void;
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
    toggleTheme: (origin) => toggleThemeWithSpread(origin),
    toggleLocale: () => applyPreferences({ locale: state.locale === 'id' ? 'en' : 'id' }),
  };
}
