import type { APIRoute } from 'astro';
import { getDb } from '../../db';
import { projectInquiries } from '../../db/schema';
import { sanitizePlainText } from '../../lib/guestbook-store';
import { checkRateLimit } from '../../lib/rate-limit';

export const prerender = false;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INQUIRY_RATE_LIMIT = 5;
const INQUIRY_RATE_WINDOW_MS = 10 * 60 * 1000;

export const POST: APIRoute = async ({ request }) => {
  try {
    const rl = await checkRateLimit({
      bucket: 'inquiry:post',
      request,
      limit: INQUIRY_RATE_LIMIT,
      windowMs: INQUIRY_RATE_WINDOW_MS,
    });

    if (!rl.allowed) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'RATE_LIMITED',
          message: {
            id: 'Terlalu banyak permintaan dalam waktu singkat. Silakan tunggu beberapa menit lalu coba lagi.',
            en: 'Too many submissions in a short time. Please wait a few minutes and try again.',
          },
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
        JSON.stringify({
          ok: false,
          code: 'INVALID_JSON',
          message: {
            id: 'Format data formulir tidak valid.',
            en: 'Invalid request payload format.',
          },
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const clientName = sanitizePlainText(body.clientName, 140);
    const clientEmail = sanitizePlainText(body.clientEmail, 180);
    const companyOrOrg = sanitizePlainText(body.companyOrOrg, 160);
    const serviceType = sanitizePlainText(body.serviceType, 100);
    const timelineTarget = sanitizePlainText(body.timelineTarget, 100);
    const projectSummary = sanitizePlainText(body.projectSummary, 4000);
    const preferredLocale = body.preferredLocale === 'en' ? 'en' : 'id';

    if (clientName.length < 2) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'VALIDATION_ERROR',
          field: 'clientName',
          message: {
            id: 'Mohon isi nama lengkap Anda minimal 2 karakter.',
            en: 'Please enter your name (at least 2 characters).',
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (!EMAIL_PATTERN.test(clientEmail)) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'VALIDATION_ERROR',
          field: 'clientEmail',
          message: {
            id: 'Mohon masukkan alamat email yang aktif dan valid.',
            en: 'Please enter a valid email address.',
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (!serviceType) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'VALIDATION_ERROR',
          field: 'serviceType',
          message: {
            id: 'Silakan pilih jenis layanan proyek yang dibutuhkan.',
            en: 'Please select the type of service you need.',
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (projectSummary.length < 15) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'VALIDATION_ERROR',
          field: 'projectSummary',
          message: {
            id: 'Ceritakan kebutuhan proyek Anda minimal 15 karakter agar ruang lingkupnya jelas.',
            en: 'Please describe your project scope in at least 15 characters.',
          },
        }),
        { status: 422, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const db = getDb();
    if (!db) {
      return new Response(
        JSON.stringify({
          ok: false,
          code: 'DB_NOT_CONFIGURED',
          message: {
            id: 'Koneksi Supabase Postgres belum diisi pada variabel DATABASE_URL. Anda tetap dapat mengirim brief ini langsung melalui tombol email di bawah.',
            en: 'Supabase Postgres DATABASE_URL is not configured yet. You can send your brief directly via the email action below.',
          },
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const [inserted] = await db
      .insert(projectInquiries)
      .values({
        clientName,
        clientEmail,
        companyOrOrg: companyOrOrg || null,
        serviceType,
        timelineTarget: timelineTarget || null,
        projectSummary,
        preferredLocale,
      })
      .returning({ id: projectInquiries.id });

    return new Response(
      JSON.stringify({
        ok: true,
        inquiryId: inserted?.id,
        message: {
          id: 'Brief proyek Anda berhasil tercatat di sistem. Rashqa akan meninjau ruang lingkupnya dan menghubungi email Anda.',
          en: 'Your project brief has been recorded. Rashqa will review the scope and reply to your email.',
        },
      }),
      { status: 201, headers: { 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('[api/inquiry] Error saving inquiry:', error);
    return new Response(
      JSON.stringify({
        ok: false,
        code: 'SERVER_ERROR',
        message: {
          id: 'Terjadi kendala saat menyimpan ke database. Silakan coba lagi atau kirim langsung ke rashqaandrean@gmail.com.',
          en: 'Failed to save inquiry to the database. Please retry or email rashqaandrean@gmail.com directly.',
        },
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};
