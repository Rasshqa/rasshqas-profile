import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';

export const ADMIN_SESSION_COOKIE_NAME = 'rashqa_admin_session';
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12;

const DEV_FALLBACK_PASSWORD = 'rashqa-admin-dev';
const DEV_FALLBACK_SECRET = 'local-dev-session-secret-change-in-env';

function isProductionRuntime(): boolean {
  return Boolean(import.meta.env?.PROD || process.env.NODE_ENV === 'production');
}

function readEnvValue(key: 'ADMIN_PASSWORD' | 'ADMIN_SESSION_SECRET'): string {
  const fromProcess = process.env[key];
  if (typeof fromProcess === 'string') {
    return fromProcess.trim();
  }
  const fromMeta = import.meta.env?.[key];
  return typeof fromMeta === 'string' ? fromMeta.trim() : '';
}

export function getAdminConfig() {
  const prod = isProductionRuntime();
  const configuredPassword = readEnvValue('ADMIN_PASSWORD');
  const configuredSecret = readEnvValue('ADMIN_SESSION_SECRET');

  if (prod) {
    return {
      configured: Boolean(configuredPassword && configuredSecret),
      password: configuredPassword,
      usingDefaultPassword: false,
      secret: configuredSecret,
    };
  }

  return {
    configured: true,
    password: configuredPassword || DEV_FALLBACK_PASSWORD,
    usingDefaultPassword: !configuredPassword,
    secret: configuredSecret || DEV_FALLBACK_SECRET,
  };
}

function signToken(issuedAt: string, secret: string): string {
  return createHmac('sha256', secret).update(`admin:${issuedAt}`).digest('hex');
}

function hashForEqual(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

export function verifyPassword(input: string): boolean {
  if (!input) return false;
  const { configured, password } = getAdminConfig();
  if (!configured || !password) return false;

  return timingSafeEqual(hashForEqual(input), hashForEqual(password));
}

export function createAdminSessionToken(issuedAtMs = Date.now(), secretOverride?: string): string | null {
  const secret = secretOverride ?? getAdminConfig().secret;
  if (!secret) return null;
  const issuedAt = String(issuedAtMs);
  return `${issuedAt}.${signToken(issuedAt, secret)}`;
}

export function verifyAdminSessionToken(
  raw: string | null | undefined,
  opts?: { secret?: string; nowMs?: number },
): boolean {
  if (!raw) return false;
  const secret = opts?.secret ?? getAdminConfig().secret;
  if (!secret) return false;

  const parts = raw.split('.');
  if (parts.length !== 2) return false;
  const [issuedAt, providedSig] = parts;
  if (!issuedAt || !providedSig || !/^\d+$/.test(issuedAt)) return false;

  const nowMs = opts?.nowMs ?? Date.now();
  const ageMs = nowMs - Number(issuedAt);
  if (!Number.isFinite(ageMs) || ageMs < 0 || ageMs > ADMIN_SESSION_TTL_SECONDS * 1000) {
    return false;
  }

  const expectedSig = signToken(issuedAt, secret);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function parseAdminSessionCookie(cookieHeader: string | null | undefined): string | null {
  if (!cookieHeader) return null;

  for (const pair of cookieHeader.split(';')) {
    const trimmed = pair.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    if (key !== ADMIN_SESSION_COOKIE_NAME) continue;
    return trimmed.slice(eqIndex + 1).trim() || null;
  }

  return null;
}

export function isAdminCookieHeaderAuthenticated(
  cookieHeader: string | null | undefined,
  opts?: { secret?: string; nowMs?: number },
): boolean {
  return verifyAdminSessionToken(parseAdminSessionCookie(cookieHeader), opts);
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    secure: isProductionRuntime() && process.env.ALLOW_INSECURE_COOKIE !== '1',
  };
}

export function setAdminSessionCookie(cookies: AstroCookies) {
  const token = createAdminSessionToken();
  if (!token) {
    throw new Error('ADMIN_AUTH_NOT_CONFIGURED');
  }
  cookies.set(ADMIN_SESSION_COOKIE_NAME, token, {
    ...getAdminCookieOptions(),
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });
}

export function clearAdminSessionCookie(cookies: AstroCookies) {
  cookies.delete(ADMIN_SESSION_COOKIE_NAME, getAdminCookieOptions());
}

export function isAdminAuthenticated(cookies: AstroCookies): boolean {
  return verifyAdminSessionToken(cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value);
}
