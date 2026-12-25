import { afterEach, describe, expect, it } from 'vitest';
import {
  ADMIN_SESSION_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  getAdminConfig,
  getAdminCookieOptions,
  isAdminCookieHeaderAuthenticated,
  verifyPassword,
} from '../src/lib/admin-auth';
import { handleAuthGuard } from '../src/lib/auth-guard';
import { handleLocaleMiddleware } from '../src/lib/locale';
import { GET as getAuth } from '../src/pages/api/rashqaaa/auth';
import type { APIContext } from 'astro';

const ORIGINAL_NODE_ENV = process.env.NODE_ENV;
const ORIGINAL_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const ORIGINAL_ADMIN_SECRET = process.env.ADMIN_SESSION_SECRET;
const ORIGINAL_ALLOW_INSECURE_COOKIE = process.env.ALLOW_INSECURE_COOKIE;

function restoreEnv() {
  if (ORIGINAL_NODE_ENV === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = ORIGINAL_NODE_ENV;

  if (ORIGINAL_ADMIN_PASSWORD === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = ORIGINAL_ADMIN_PASSWORD;

  if (ORIGINAL_ADMIN_SECRET === undefined) delete process.env.ADMIN_SESSION_SECRET;
  else process.env.ADMIN_SESSION_SECRET = ORIGINAL_ADMIN_SECRET;

  if (ORIGINAL_ALLOW_INSECURE_COOKIE === undefined) delete process.env.ALLOW_INSECURE_COOKIE;
  else process.env.ALLOW_INSECURE_COOKIE = ORIGINAL_ALLOW_INSECURE_COOKIE;
}

afterEach(() => {
  restoreEnv();
});

describe('admin auth and handleAuthGuard', () => {
  it('redirects unauthenticated /rashqaaa requests to /rashqaaa/login with 302', async () => {
    const req = new Request('https://example.com/rashqaaa');
    const res = await handleAuthGuard({ request: req }, async () => new Response('secret', { status: 200 }));

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/rashqaaa/login');
  });

  it('redirects unauthenticated nested /rashqaaa/subpath requests with 302', async () => {
    const req = new Request('https://example.com/rashqaaa/items/');
    const res = await handleAuthGuard({ request: req }, async () => new Response('secret', { status: 200 }));

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/rashqaaa/login');
  });

  it('allows unauthenticated access to /rashqaaa/login and /api/rashqaaa/auth', async () => {
    const loginRes = await handleAuthGuard(
      { request: new Request('https://example.com/rashqaaa/login') },
      async () => new Response('login page', { status: 200 }),
    );
    expect(loginRes.status).toBe(200);

    const authApiRes = await handleAuthGuard(
      { request: new Request('https://example.com/api/rashqaaa/auth', { method: 'POST' }) },
      async () => new Response('auth handler', { status: 200 }),
    );
    expect(authApiRes.status).toBe(200);
  });

  it('rejects unauthenticated /api/rashqaaa/* requests with 401 JSON', async () => {
    const req = new Request('https://example.com/api/rashqaaa/items', { method: 'POST' });
    const res = await handleAuthGuard({ request: req }, async () => new Response('ok', { status: 200 }));

    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body).toEqual({ ok: false, message: 'Unauthorized' });
  });

  it('does NOT intercept legacy /admin or /api/admin/* so Astro returns 404', async () => {
    const adminPageRes = await handleAuthGuard(
      { request: new Request('https://example.com/admin') },
      async () => new Response('not found', { status: 404 }),
    );
    expect(adminPageRes.status).toBe(404);
    expect(adminPageRes.headers.get('location')).toBeNull();

    const adminApiRes = await handleAuthGuard(
      { request: new Request('https://example.com/api/admin/content') },
      async () => new Response('not found', { status: 404 }),
    );
    expect(adminApiRes.status).toBe(404);
  });

  it('accepts valid signed session cookie and rejects tampered or expired cookies', async () => {
    process.env.NODE_ENV = 'test';
    process.env.ADMIN_SESSION_SECRET = 'unit-test-secret-123456';

    const now = Date.now();
    const validToken = createAdminSessionToken(now);
    expect(validToken).toBeTruthy();

    const cookieHeader = `other=1; ${ADMIN_SESSION_COOKIE_NAME}=${validToken}`;
    expect(isAdminCookieHeaderAuthenticated(cookieHeader, { nowMs: now + 1000 })).toBe(true);

    const allowedRes = await handleAuthGuard(
      { request: new Request('https://example.com/api/rashqaaa/skills', { headers: { cookie: cookieHeader } }) },
      async () => new Response('ok', { status: 200 }),
    );
    expect(allowedRes.status).toBe(200);

    // Tampered signature
    const tampered = `${validToken?.slice(0, -1)}${validToken?.endsWith('a') ? 'b' : 'a'}`;
    expect(isAdminCookieHeaderAuthenticated(`${ADMIN_SESSION_COOKIE_NAME}=${tampered}`)).toBe(false);

    // Expired cookie
    const expiredMs = now + (ADMIN_SESSION_TTL_SECONDS + 10) * 1000;
    expect(isAdminCookieHeaderAuthenticated(cookieHeader, { nowMs: expiredMs })).toBe(false);

    // Substring key collision must NOT authenticate
    expect(isAdminCookieHeaderAuthenticated(`fake_${ADMIN_SESSION_COOKIE_NAME}=${validToken}`)).toBe(false);
  });

  it('refuses default dev credentials in production when env vars are unset', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ADMIN_PASSWORD;
    delete process.env.ADMIN_SESSION_SECRET;

    const cfg = getAdminConfig();
    expect(cfg.configured).toBe(false);
    expect(cfg.usingDefaultPassword).toBe(false);
    expect(verifyPassword('rashqa-admin-dev')).toBe(false);
    expect(verifyPassword('')).toBe(false);

    const token = createAdminSessionToken(Date.now(), 'local-dev-session-secret-change-in-env');
    expect(isAdminCookieHeaderAuthenticated(`${ADMIN_SESSION_COOKIE_NAME}=${token}`)).toBe(false);
  });

  it('accepts configured env credentials in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.ADMIN_PASSWORD = 'strong-prod-password';
    process.env.ADMIN_SESSION_SECRET = 'strong-prod-session-secret-xyz';

    const cfg = getAdminConfig();
    expect(cfg.configured).toBe(true);
    expect(verifyPassword('rashqa-admin-dev')).toBe(false);
    expect(verifyPassword('strong-prod-password')).toBe(true);
  });

  it('composes cleanly with locale middleware and preserves 302 Location + locale cookie', async () => {
    const locals: { locale?: 'id' | 'en' } = {};
    const req = new Request('https://example.com/rashqaaa', {
      headers: { 'accept-language': 'id-ID,id;q=0.9' },
    });

    const res = await handleLocaleMiddleware({ request: req, locals }, () =>
      handleAuthGuard({ request: req }, async () => new Response('secret', { status: 200 })),
    );

    expect(res.status).toBe(302);
    expect(res.headers.get('location')).toBe('/rashqaaa/login');
    expect(locals.locale).toBe('id');
    expect(res.headers.get('set-cookie')).toContain('rashqa_locale=id');
  });

  it('normalizes encoded and repeated slashes and rejects malformed encodings with 400', async () => {
    const encodedRes = await handleAuthGuard(
      { request: new Request('https://example.com/api/%72ashqaaa/items', { method: 'POST' }) },
      async () => new Response('ok', { status: 200 }),
    );
    expect(encodedRes.status).toBe(401);

    const doubleSlashRes = await handleAuthGuard(
      { request: new Request('https://example.com/api/rashqaaa//items', { method: 'GET' }) },
      async () => new Response('ok', { status: 200 }),
    );
    expect(doubleSlashRes.status).toBe(401);

    const badEncodingRes = await handleAuthGuard(
      { request: new Request('https://example.com/api/%ZZ/items', { method: 'GET' }) },
      async () => new Response('ok', { status: 200 }),
    );
    expect(badEncodingRes.status).toBe(400);
  });

  it('defaults admin session cookie to Secure in production unless ALLOW_INSECURE_COOKIE=1', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.ALLOW_INSECURE_COOKIE;
    expect(getAdminCookieOptions().secure).toBe(true);

    process.env.ALLOW_INSECURE_COOKIE = '1';
    expect(getAdminCookieOptions().secure).toBe(false);
  });

  it('does not disclose DB or default-password state on unauthenticated GET /api/rashqaaa/auth', async () => {
    const res = await getAuth({
      cookies: { get: () => undefined },
    } as unknown as APIContext);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ authenticated: false });
  });
});
