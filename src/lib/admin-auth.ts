import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';

const COOKIE_NAME = 'rashqa_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12;

export function getAdminConfig() {
  const configuredPassword = import.meta.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD || '';
  const secret =
    import.meta.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    'local-dev-session-secret-change-in-env';

  return {
    password: configuredPassword || 'rashqa-admin-dev',
    usingDefaultPassword: !configuredPassword,
    secret,
  };
}

function signToken(issuedAt: string, secret: string): string {
  return createHmac('sha256', secret).update(`admin:${issuedAt}`).digest('hex');
}

export function verifyPassword(input: string): boolean {
  const { password } = getAdminConfig();
  const a = Buffer.from(input);
  const b = Buffer.from(password);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function setAdminSessionCookie(cookies: AstroCookies) {
  const { secret } = getAdminConfig();
  const issuedAt = String(Date.now());
  const sig = signToken(issuedAt, secret);
  cookies.set(COOKIE_NAME, `${issuedAt}.${sig}`, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
    secure: import.meta.env.PROD && Boolean(process.env.VERCEL || process.env.HTTPS),
  });
}

export function clearAdminSessionCookie(cookies: AstroCookies) {
  cookies.delete(COOKIE_NAME, { path: '/' });
}

export function isAdminAuthenticated(cookies: AstroCookies): boolean {
  const raw = cookies.get(COOKIE_NAME)?.value;
  if (!raw) return false;
  const [issuedAt, providedSig] = raw.split('.');
  if (!issuedAt || !providedSig) return false;

  const ageMs = Date.now() - Number(issuedAt);
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > SESSION_TTL_SECONDS * 1000) {
    return false;
  }

  const { secret } = getAdminConfig();
  const expectedSig = signToken(issuedAt, secret);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
