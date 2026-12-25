import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applyPreferences, readPreferences } from '../src/lib/preferences';

describe('preferences cookie, localStorage, html lang, and island sync', () => {
  let cookieWrites: string[];
  let cookies: Map<string, string>;
  let storage: Map<string, string>;
  let documentElement: { lang: string; dataset: Record<string, string> };
  let windowMock: EventTarget & { localStorage: Storage };

  beforeEach(() => {
    cookieWrites = [];
    cookies = new Map<string, string>();
    storage = new Map<string, string>();
    documentElement = {
      lang: 'en',
      dataset: {},
    };

    const localStorageMock = {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => {
        storage.set(key, String(value));
      },
      removeItem: (key: string) => {
        storage.delete(key);
      },
      clear: () => {
        storage.clear();
      },
      key: (index: number) => Array.from(storage.keys())[index] ?? null,
      get length() {
        return storage.size;
      },
    } satisfies Storage;

    windowMock = Object.assign(new EventTarget(), {
      localStorage: localStorageMock,
    });

    const documentMock = {
      documentElement,
      get cookie() {
        return Array.from(cookies.entries())
          .map(([key, value]) => `${key}=${value}`)
          .join('; ');
      },
      set cookie(raw: string) {
        cookieWrites.push(raw);
        const firstSegment = raw.split(';')[0] ?? '';
        const eqIndex = firstSegment.indexOf('=');
        if (eqIndex !== -1) {
          const name = firstSegment.slice(0, eqIndex).trim();
          const value = firstSegment.slice(eqIndex + 1).trim();
          if (name) {
            cookies.set(name, value);
          }
        }
      },
    };

    vi.stubGlobal('window', windowMock);
    vi.stubGlobal('document', documentMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('1. readPreferences() returns en from rashqa_locale=en cookie even when localStorage holds stale id', () => {
    document.cookie = 'rashqa_locale=en';
    window.localStorage.setItem('rashqa_locale', 'id');

    expect(readPreferences()).toEqual({ locale: 'en', theme: 'light' });
  });

  it('2. readPreferences() falls back to valid localStorage value when cookie is absent', () => {
    window.localStorage.setItem('rashqa_locale', 'id');

    expect(readPreferences()).toEqual({ locale: 'id', theme: 'light' });
  });

  it('3. readPreferences() falls back to valid documentElement.lang and defaults to en when all are absent or invalid', () => {
    document.documentElement.lang = 'id';
    expect(readPreferences()).toEqual({ locale: 'id', theme: 'light' });

    document.documentElement.lang = 'fr';
    expect(readPreferences()).toEqual({ locale: 'en', theme: 'light' });

    document.documentElement.lang = '';
    expect(readPreferences()).toEqual({ locale: 'en', theme: 'light' });
  });

  it('4. applyPreferences({ locale: "id" }) updates cookie, localStorage, html lang, and dispatches rashqa:preferences', () => {
    let receivedDetail: unknown = null;
    window.addEventListener('rashqa:preferences', (event) => {
      receivedDetail = (event as CustomEvent).detail;
    });

    applyPreferences({ locale: 'id' });

    expect(cookieWrites).toEqual(['rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax']);
    expect(document.cookie).toBe('rashqa_locale=id');
    expect(window.localStorage.getItem('rashqa_locale')).toBe('id');
    expect(document.documentElement.lang).toBe('id');
    expect(receivedDetail).toEqual({ locale: 'id', theme: 'light' });
  });

  it('5. applyPreferences({ theme: "dark" }) preserves valid rashqa_locale cookie over stale localStorage and updates theme', () => {
    document.cookie = 'rashqa_locale=id';
    cookieWrites = [];
    window.localStorage.setItem('rashqa_locale', 'en');

    let receivedDetail: unknown = null;
    window.addEventListener('rashqa:preferences', (event) => {
      receivedDetail = (event as CustomEvent).detail;
    });

    applyPreferences({ theme: 'dark' });

    expect(cookieWrites).toEqual([]);
    expect(document.cookie).toBe('rashqa_locale=id');
    expect(window.localStorage.getItem('rashqa_locale')).toBe('id');
    expect(window.localStorage.getItem('rashqa_theme')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.lang).toBe('id');
    expect(receivedDetail).toEqual({ locale: 'id', theme: 'dark' });
  });
});
