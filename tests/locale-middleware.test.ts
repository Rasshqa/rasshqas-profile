import { describe, expect, it } from 'vitest';
import {
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
  buildLocaleCookie,
  handleLocaleMiddleware,
  isLocale,
  parseAcceptLanguage,
  parseLocaleCookie,
  resolveRequestLocale,
} from '../src/lib/locale';
import type { Locale } from '../src/data/portfolio';

function makeRequest(headers: Record<string, string> = {}): Request {
  return new Request('https://example.com/', { headers });
}

describe('locale helpers and handleLocaleMiddleware', () => {
  it('1. detects Indonesian from Accept-Language id-ID,id;q=0.9,en-US;q=0.8 when no cookie is present', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok', { status: 200 }),
    );

    expect(locals.locale).toBe('id');
    expect(res.headers.get('set-cookie')).toBe(
      `${LOCALE_COOKIE_NAME}=id; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`,
    );
    expect(res.headers.get('set-cookie')).toBe(
      'rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax',
    );
  });

  it('2. detects Indonesian case-insensitively from Accept-Language: ID', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'ID' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('id');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('id'));
  });

  it('3. resolves English from Accept-Language: en-US,en;q=0.9', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'en-US,en;q=0.9' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBe(
      'rashqa_locale=en; Path=/; Max-Age=31536000; SameSite=Lax',
    );
  });

  it('4. defaults to English for non-id Accept-Language: fr-FR,fr;q=0.9,de;q=0.8', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'fr-FR,fr;q=0.9,de;q=0.8' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('en'));
  });

  it('5. defaults to English when Accept-Language and cookie are missing', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest();

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('en'));
  });

  it('6. selects primary highest q weight: en-US;q=0.9,id-ID;q=0.8 -> en', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'en-US;q=0.9,id-ID;q=0.8' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('en'));
  });

  it('7. selects highest q weight even when listed second: fr-FR;q=0.5, id-ID;q=0.9 -> id', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'fr-FR;q=0.5, id-ID;q=0.9' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('id');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('id'));
  });

  it('8. excludes q=0 language tags: id-ID;q=0, en-US;q=0.8 -> en', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'id-ID;q=0, en-US;q=0.8' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('en'));
  });

  it('9. ignores malformed q values without throwing: id-ID;q=invalid, en-US;q=0.5 -> en', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'id-ID;q=invalid, en-US;q=0.5' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('en'));
  });

  it('10. defaults to en when only id-ID;q=0 is provided', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'id-ID;q=0' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBe(buildLocaleCookie('en'));
  });

  it('11. honors Cookie: rashqa_locale=id over Accept-Language: en-US,en;q=0.9 without setting cookie', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({
      cookie: 'rashqa_locale=id',
      'accept-language': 'en-US,en;q=0.9',
    });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('id');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('12. honors Cookie: rashqa_locale=en over Accept-Language: id-ID,id;q=0.9 without setting cookie', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({
      cookie: 'rashqa_locale=en',
      'accept-language': 'id-ID,id;q=0.9',
    });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('13. matches exact cookie key without substring collision: my_rashqa_locale=id; other=1; rashqa_locale=en -> en', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({
      cookie: 'my_rashqa_locale=id; other=1; rashqa_locale=en',
      'accept-language': 'id-ID',
    });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('en');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(parseLocaleCookie('my_rashqa_locale=id; other=1')).toBeNull();
  });

  it('14. treats invalid Cookie: rashqa_locale=fr as absent, resolves from Accept-Language: id-ID, and overwrites cookie', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({
      cookie: 'rashqa_locale=fr',
      'accept-language': 'id-ID',
    });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response('ok'),
    );

    expect(locals.locale).toBe('id');
    expect(res.headers.get('set-cookie')).toBe(
      'rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax',
    );
  });

  it('15. preserves downstream status, body, and existing Set-Cookie headers when appending rashqa_locale', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'id-ID' });

    const res = await handleLocaleMiddleware({ request: req, locals }, async () => {
      const headers = new Headers({
        'content-type': 'text/plain; charset=utf-8',
      });
      headers.append('set-cookie', 'session=abc; HttpOnly');
      return new Response('hello world', { status: 201, headers });
    });

    expect(res.status).toBe(201);
    expect(await res.text()).toBe('hello world');
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    expect(res.headers.getSetCookie()).toEqual([
      'session=abc; HttpOnly',
      'rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax',
    ]);
  });

  it('16. handles immutable Response.redirect without throwing and appends Set-Cookie while keeping Location', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'id-ID' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => Response.redirect('https://example.com/cv', 302),
    );

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('https://example.com/cv');
    expect(res.headers.getSetCookie()).toEqual([
      'rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax',
    ]);
  });

  it('17. handles 204 No Content response with null body without throwing and appends Set-Cookie', async () => {
    const locals: { locale?: Locale } = {};
    const req = makeRequest({ 'accept-language': 'en-US' });

    const res = await handleLocaleMiddleware(
      { request: req, locals },
      async () => new Response(null, { status: 204 }),
    );

    expect(res.status).toBe(204);
    expect(res.body).toBeNull();
    expect(res.headers.getSetCookie()).toEqual([
      'rashqa_locale=en; Path=/; Max-Age=31536000; SameSite=Lax',
    ]);
    expect(isLocale('id')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(parseAcceptLanguage(undefined)).toBe('en');
    expect(resolveRequestLocale(req)).toEqual({ locale: 'en', shouldSetCookie: true });
  });

  it('18. skips Set-Cookie header on /sitemap.xml and /robots.txt crawler endpoints', async () => {
    for (const path of ['/sitemap.xml', '/robots.txt']) {
      const locals: { locale?: Locale } = {};
      const req = new Request(`https://www.rasshqa.my.id${path}`, {
        headers: { 'accept-language': 'id-ID' },
      });

      const res = await handleLocaleMiddleware(
        { request: req, locals },
        async () => new Response('ok', { status: 200 }),
      );

      expect(locals.locale).toBe('id');
      expect(res.headers.get('set-cookie')).toBeNull();
    }
  });
});
