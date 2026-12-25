import type { APIRoute } from 'astro';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import {
  isDatabaseConfigured,
  isValidSectionKey,
  loadPortfolioData,
  savePortfolioSection,
} from '../../../lib/content-store';

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdminAuthenticated(cookies)) {
    return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const data = await loadPortfolioData();
  return new Response(
    JSON.stringify({ ok: true, dbConnected: isDatabaseConfigured(), data }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) {
    return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = await request.json().catch(() => null);
  const sectionKey = String(body?.sectionKey ?? '');
  if (!isValidSectionKey(sectionKey) || body?.payload === undefined) {
    return new Response(
      JSON.stringify({ ok: false, message: 'Section key atau payload tidak valid.' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  try {
    await savePortfolioSection(sectionKey, body.payload);
    return new Response(
      JSON.stringify({ ok: true, message: `Bagian "${sectionKey}" tersimpan ke Supabase Postgres.` }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    const isMissingDb =
      error instanceof Error && error.message === 'DATABASE_URL_NOT_CONFIGURED';
    return new Response(
      JSON.stringify({
        ok: false,
        code: isMissingDb ? 'DB_NOT_CONFIGURED' : 'DB_WRITE_ERROR',
        message: isMissingDb
          ? 'DATABASE_URL Supabase Postgres belum diisi pada file .env. Isi DATABASE_URL untuk menyimpan perubahan ke database.'
          : 'Gagal menyimpan data ke Supabase Postgres.',
      }),
      { status: isMissingDb ? 503 : 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
