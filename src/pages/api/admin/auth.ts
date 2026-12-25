import type { APIRoute } from 'astro';
import {
  clearAdminSessionCookie,
  getAdminConfig,
  isAdminAuthenticated,
  setAdminSessionCookie,
  verifyPassword,
} from '../../../lib/admin-auth';
import { isDatabaseConfigured } from '../../../lib/content-store';

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  const { usingDefaultPassword } = getAdminConfig();
  return new Response(
    JSON.stringify({
      authenticated: isAdminAuthenticated(cookies),
      usingDefaultPassword,
      dbConnected: isDatabaseConfigured(),
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

export const POST: APIRoute = async ({ request, cookies }) => {
  const body = await request.json().catch(() => null);
  const password = String(body?.password ?? '');
  if (!verifyPassword(password)) {
    return new Response(
      JSON.stringify({ ok: false, message: 'Password admin salah.' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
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
