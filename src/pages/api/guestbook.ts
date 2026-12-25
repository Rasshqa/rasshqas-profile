import type { APIRoute } from 'astro';
import { createGuestbookEntry, listGuestbook } from '../../lib/guestbook-store';
import { checkRateLimit } from '../../lib/rate-limit';

export const prerender = false;

export const GUESTBOOK_RATE_LIMIT = 5;
export const GUESTBOOK_RATE_WINDOW_MS = 10 * 60 * 1000;

export const GET: APIRoute = async ({ url }) => {
  const limit = url.searchParams.get('limit') ?? '50';
  const entries = await listGuestbook(Number(limit));

  return new Response(JSON.stringify({ ok: true, entries }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};

export const POST: APIRoute = async ({ request }) => {
  const rl = await checkRateLimit({
    bucket: 'guestbook:post',
    request,
    limit: GUESTBOOK_RATE_LIMIT,
    windowMs: GUESTBOOK_RATE_WINDOW_MS,
  });

  if (!rl.allowed) {
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Terlalu banyak pesan dikirim. Coba lagi beberapa menit lagi.',
      }),
      {
        status: 429,
        headers: {
          'Content-Type': 'application/json',
          'Retry-After': String(rl.retryAfterSeconds),
        },
      },
    );
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return new Response(
      JSON.stringify({ ok: false, code: 'INVALID_JSON', message: 'Invalid JSON payload.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  try {
    const entry = await createGuestbookEntry({
      name: (body as Record<string, unknown>).name,
      message: (body as Record<string, unknown>).message,
    });

    return new Response(JSON.stringify({ ok: true, entry }), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const code = error instanceof Error ? error.message : 'SERVER_ERROR';
    if (code === 'INVALID_GUESTBOOK_NAME') {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'VALIDATION_ERROR',
          field: 'name',
          message: 'Name must be between 1 and 80 characters.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (code === 'INVALID_GUESTBOOK_MESSAGE') {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'VALIDATION_ERROR',
          field: 'message',
          message: 'Message must be between 1 and 500 characters.',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (code === 'DATABASE_URL_NOT_CONFIGURED') {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'DB_NOT_CONFIGURED',
          message: 'Guestbook database is not configured yet.',
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(
      JSON.stringify({ ok: false, code: 'SERVER_ERROR', message: 'Failed to save guestbook entry.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};
