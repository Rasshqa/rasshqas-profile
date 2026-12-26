import type { Locale } from '../data/portfolio';

export const LOCALE_COOKIE_NAME = 'rashqa_locale';
export const LOCALE_COOKIE_MAX_AGE = 31536000;

export function isLocale(value: unknown): value is Locale {
  return value === 'id' || value === 'en';
}

export function parseLocaleCookie(cookieHeader: string | null | undefined): Locale | null {
  if (!cookieHeader) {
    return null;
  }

  for (const pair of cookieHeader.split(';')) {
    const trimmed = pair.trim();
    if (!trimmed) {
      continue;
    }

    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, eqIndex).trim();
    if (key !== LOCALE_COOKIE_NAME) {
      continue;
    }

    const value = trimmed.slice(eqIndex + 1).trim();
    return isLocale(value) ? value : null;
  }

  return null;
}

export function parseAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) {
    return 'en';
  }

  const candidates: Array<{ tag: string; q: number; index: number }> = [];
  const entries = header.split(',');

  for (let index = 0; index < entries.length; index++) {
    const parts = entries[index].split(';');
    const tag = parts[0].trim().toLowerCase();
    if (!tag) {
      continue;
    }

    let q = 1;
    let valid = true;

    for (let i = 1; i < parts.length; i++) {
      const param = parts[i].trim();
      if (!param) {
        continue;
      }

      const eqIndex = param.indexOf('=');
      if (eqIndex === -1) {
        continue;
      }

      const key = param.slice(0, eqIndex).trim().toLowerCase();
      if (key !== 'q') {
        continue;
      }

      const rawQ = param.slice(eqIndex + 1).trim();
      if (!/^\d+(?:\.\d+)?$/.test(rawQ)) {
        valid = false;
        break;
      }

      const parsed = Number(rawQ);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
        valid = false;
        break;
      }

      q = parsed;
    }

    if (!valid || q === 0) {
      continue;
    }

    candidates.push({ tag, q, index });
  }

  if (candidates.length === 0) {
    return 'en';
  }

  candidates.sort((a, b) => b.q - a.q || a.index - b.index);
  return candidates[0].tag.startsWith('id') ? 'id' : 'en';
}

export function resolveRequestLocale(request: Request): {
  locale: Locale;
  shouldSetCookie: boolean;
} {
  const cookieLocale = parseLocaleCookie(request.headers.get('cookie'));
  if (cookieLocale !== null) {
    return { locale: cookieLocale, shouldSetCookie: false };
  }

  return {
    locale: parseAcceptLanguage(request.headers.get('accept-language')),
    shouldSetCookie: true,
  };
}

export function buildLocaleCookie(locale: Locale): string {
  return `${LOCALE_COOKIE_NAME}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`;
}

const STATELESS_CRAWLER_PATHS = new Set(['/sitemap.xml', '/robots.txt']);

export async function handleLocaleMiddleware(
  context: { request: Request; locals: { locale?: Locale } },
  next: () => Response | Promise<Response>,
): Promise<Response> {
  const { locale, shouldSetCookie } = resolveRequestLocale(context.request);
  context.locals.locale = locale;

  const response = await next();
  if (!shouldSetCookie) {
    return response;
  }

  let pathname = '';
  try {
    pathname = new URL(context.request.url).pathname;
  } catch {
    pathname = '';
  }
  if (STATELESS_CRAWLER_PATHS.has(pathname)) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.append('Set-Cookie', buildLocaleCookie(locale));

  const isNullBodyStatus =
    response.status === 204 || response.status === 205 || response.status === 304;

  return new Response(isNullBodyStatus ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
