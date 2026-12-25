import type { APIRoute } from 'astro';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import { isDatabaseConfigured } from '../../../lib/content-store';
import { deleteGuestbookEntry, listGuestbook } from '../../../lib/guestbook-store';

export const prerender = false;

function unauthorized() {
  return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ cookies, url }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const limit = Number(url.searchParams.get('limit') ?? '100');
  const entries = await listGuestbook(limit);
  return new Response(
    JSON.stringify({ ok: true, dbConnected: isDatabaseConfigured(), entries }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? '').trim();
  if (!id) {
    return new Response(JSON.stringify({ ok: false, message: 'Entry ID wajib diisi.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const removed = await deleteGuestbookEntry(id);
    if (!removed) {
      return new Response(JSON.stringify({ ok: false, message: 'Entry tidak ditemukan.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ ok: true, deletedId: id }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'DB_WRITE_ERROR';
    return new Response(JSON.stringify({ ok: false, code: msg, message: msg }), {
      status: msg === 'DATABASE_URL_NOT_CONFIGURED' ? 503 : 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
