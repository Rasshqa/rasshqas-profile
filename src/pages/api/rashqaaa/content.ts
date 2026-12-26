import type { APIRoute } from 'astro';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import {
  ContentValidationError,
  isAdminEditableContentKey,
  isDatabaseConfigured,
  loadPortfolioData,
  savePortfolioSection,
} from '../../../lib/content-store';

export const prerender = false;

function unauthorized() {
  return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const data = await loadPortfolioData();
  return new Response(
    JSON.stringify({
      ok: true,
      dbConnected: isDatabaseConfigured(),
      data: {
        profile: data.profile,
        services: data.services,
        books: data.books,
        records: data.records,
        basement: data.basement,
        lab: data.lab,
      },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const body = await request.json().catch(() => null);
  const sectionKey = String(body?.sectionKey ?? '');
  if (!isAdminEditableContentKey(sectionKey) || body?.payload === undefined) {
    return new Response(
      JSON.stringify({
        ok: false,
        message: 'Section key must be one of profile, services, books, records, basement, lab.',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  try {
    await savePortfolioSection(sectionKey, body.payload);
    return new Response(
      JSON.stringify({ ok: true, message: `Saved "${sectionKey}".` }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    if (error instanceof ContentValidationError) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'VALIDATION_ERROR',
          message: error.message,
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }
    const isMissingDb =
      error instanceof Error && error.message === 'DATABASE_URL_NOT_CONFIGURED';
    if (!isMissingDb) {
      console.error('[api/rashqaaa/content] Save error:', error);
    }
    return new Response(
      JSON.stringify({
        ok: false,
        code: isMissingDb ? 'DB_NOT_CONFIGURED' : 'DB_WRITE_ERROR',
        message: isMissingDb
          ? 'DATABASE_URL is not configured yet.'
          : 'Failed to save content section.',
      }),
      { status: isMissingDb ? 503 : 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};
