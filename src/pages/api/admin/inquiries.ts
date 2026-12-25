import type { APIRoute } from 'astro';
import { desc, eq } from 'drizzle-orm';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import { ensureCmsTables, isDatabaseConfigured } from '../../../lib/content-store';
import { getDb } from '../../../db';
import { projectInquiries } from '../../../db/schema';

export const prerender = false;

export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdminAuthenticated(cookies)) {
    return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  if (!isDatabaseConfigured()) {
    return new Response(
      JSON.stringify({ ok: true, dbConnected: false, inquiries: [] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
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
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch {
    return new Response(
      JSON.stringify({ ok: false, message: 'Gagal membaca daftar brief proyek dari Supabase.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) {
    return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body = await request.json().catch(() => null);
  const id = Number(body?.id);
  if (!Number.isInteger(id) || id <= 0) {
    return new Response(JSON.stringify({ ok: false, message: 'ID tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const db = getDb();
  if (!db) {
    return new Response(
      JSON.stringify({ ok: false, message: 'DATABASE_URL belum dikonfigurasi.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }

  await db.delete(projectInquiries).where(eq(projectInquiries.id, id));
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
