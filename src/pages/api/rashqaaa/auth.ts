import type { APIRoute } from 'astro';
import {
  clearAdminSessionCookie,
  getAdminConfig,
  isAdminAuthenticated,
  setAdminSessionCookie,
  verifyPassword,
} from '../../../lib/admin-auth';
import { isDatabaseConfigured } from '../../../lib/content-store';
import { checkRateLimit } from '../../../lib/rate-limit';

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  const authenticated = isAdminAuthenticated(cookies);
  if (!authenticated) {
    return new Response(JSON.stringify({ authenticated: false }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const { configured, usingDefaultPassword } = getAdminConfig();
  return new Response(
    JSON.stringify({
      authenticated: true,
      configured,
      usingDefaultPassword,
      dbConnected: isDatabaseConfigured(),
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const rl = await checkRateLimit({
    bucket: 'rashqaaa:auth',
    request,
    limit: 10,
    windowMs: 10 * 60 * 1000,
  });

  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ ok: false, message: 'Too many login attempts. Wait a few minutes.' }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(rl.retryAfterSeconds),
        },
      },
    );
  }

  const { configured } = getAdminConfig();
  if (!configured) {
    return new Response(
      JSON.stringify({
        ok: false,
        message: 'ADMIN_PASSWORD and ADMIN_SESSION_SECRET must be set in production.',
      }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const body = await request.json().catch(() => null);
  const password = String(body?.password ?? '');
  if (!verifyPassword(password)) {
    return new Response(
      JSON.stringify({ ok: false, message: 'Password salah.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } },
    );
  }

  setAdminSessionCookie(cookies);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const DELETE: APIRoute = async ({ cookies }) => {
  clearAdminSessionCookie(cookies);
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
