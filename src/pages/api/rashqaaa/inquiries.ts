import type { APIRoute } from 'astro';
import { desc, eq } from 'drizzle-orm';
import { getDb } from '../../../db';
import { projectInquiries } from '../../../db/schema';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import { ensureCmsTables, isDatabaseConfigured } from '../../../lib/content-store';

export const prerender = false;

function unauthorized() {
  return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  if (!isDatabaseConfigured()) {
    return new Response(
      JSON.stringify({ ok: true, dbConnected: false, inquiries: [] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  }

  try {
    await ensureCmsTables();
    const db = getDb()!;
    const rows = await db
      .select()
      .from(projectInquiries)
      .orderBy(desc(projectInquiries.createdAt));

    return new Response(
      JSON.stringify({ ok: true, dbConnected: true, inquiries: rows }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('[api/rashqaaa/inquiries] Read error:', error);
    return new Response(
      JSON.stringify({ ok: false, message: 'Failed to read inquiries.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ ok: false, message: 'Invalid inquiry ID.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const db = getDb();
  if (!db) {
    return new Response(
      JSON.stringify({ ok: false, message: 'DATABASE_URL is not configured.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } },
    );
  }

  await db.delete(projectInquiries).where(eq(projectInquiries.id, id));
  return new Response(JSON.stringify({ ok: true, deletedId: id }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
