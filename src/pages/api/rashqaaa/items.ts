import type { APIRoute } from 'astro';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import { isDatabaseConfigured } from '../../../lib/content-store';
import {
  createItem,
  deleteItem,
  listItems,
  updateItem,
} from '../../../lib/items-store';
import { deleteOwnedStorageUrl } from '../../../lib/media-upload';

export const prerender = false;

function unauthorized() {
  return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ cookies, url }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const type = url.searchParams.get('type') ?? 'ALL';
  const page = url.searchParams.get('page') ?? '1';
  const limit = url.searchParams.get('limit') ?? '16';
  const result = await listItems({ type, page, limit });

  return new Response(
    JSON.stringify({ ok: true, dbConnected: isDatabaseConfigured(), ...result }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
};

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return new Response(JSON.stringify({ ok: false, message: 'Payload tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const item = await createItem(body);
    return new Response(JSON.stringify({ ok: true, item }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'DB_WRITE_ERROR';
    const status =
      msg === 'DATABASE_URL_NOT_CONFIGURED'
        ? 503
        : msg.startsWith('ITEM_')
        ? 400
        : 500;
    return new Response(JSON.stringify({ ok: false, code: msg, message: msg }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? '').trim();
  if (!id) {
    return new Response(JSON.stringify({ ok: false, message: 'Item ID wajib diisi.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const result = await updateItem(id, body);
    if (!result) {
      return new Response(JSON.stringify({ ok: false, message: 'Item tidak ditemukan.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const cleanupPromises: Promise<boolean>[] = [];
    if (
      result.previous.imageUrl &&
      result.previous.imageUrl !== result.updated.imageUrl
    ) {
      cleanupPromises.push(deleteOwnedStorageUrl(result.previous.imageUrl));
    }
    if (
      result.previous.thumbUrl &&
      result.previous.thumbUrl !== result.updated.thumbUrl
    ) {
      cleanupPromises.push(deleteOwnedStorageUrl(result.previous.thumbUrl));
    }
    await Promise.allSettled(cleanupPromises);

    return new Response(JSON.stringify({ ok: true, item: result.updated }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'DB_WRITE_ERROR';
    const status =
      msg === 'DATABASE_URL_NOT_CONFIGURED'
        ? 503
        : msg.startsWith('ITEM_')
        ? 400
        : 500;
    return new Response(JSON.stringify({ ok: false, code: msg, message: msg }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? '').trim();
  if (!id) {
    return new Response(JSON.stringify({ ok: false, message: 'Item ID wajib diisi.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const deleted = await deleteItem(id);
    if (!deleted) {
      return new Response(JSON.stringify({ ok: false, message: 'Item tidak ditemukan.' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await Promise.allSettled([
      deleteOwnedStorageUrl(deleted.imageUrl),
      deleteOwnedStorageUrl(deleted.thumbUrl),
    ]);

    return new Response(JSON.stringify({ ok: true, deletedId: deleted.id }), {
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
