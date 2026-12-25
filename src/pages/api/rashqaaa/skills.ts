import type { APIRoute } from 'astro';
import { isAdminAuthenticated } from '../../../lib/admin-auth';
import { isDatabaseConfigured } from '../../../lib/content-store';
import { deleteSkill, listSkills, upsertSkill } from '../../../lib/skills-store';

export const prerender = false;

function unauthorized() {
  return new Response(JSON.stringify({ ok: false, message: 'Unauthorized' }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' },
  });
}

export const GET: APIRoute = async ({ cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const skills = await listSkills();
  return new Response(
    JSON.stringify({ ok: true, dbConnected: isDatabaseConfigured(), skills }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
};

async function handleUpsert(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') {
    return new Response(JSON.stringify({ ok: false, message: 'Payload tidak valid.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const skill = await upsertSkill(body);
    return new Response(JSON.stringify({ ok: true, skill }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'DB_WRITE_ERROR';
    if (msg === 'DATABASE_URL_NOT_CONFIGURED') {
      return new Response(JSON.stringify({ ok: false, code: 'DB_NOT_CONFIGURED', message: 'DATABASE_URL is not configured.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (msg.startsWith('SKILL_')) {
      return new Response(JSON.stringify({ ok: false, code: msg, message: msg }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    console.error('[api/rashqaaa/skills] Upsert error:', error);
    return new Response(JSON.stringify({ ok: false, code: 'DB_WRITE_ERROR', message: 'Failed to save skill.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

export const POST: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();
  return handleUpsert(request);
};

export const PUT: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();
  return handleUpsert(request);
};

export const DELETE: APIRoute = async ({ request, cookies }) => {
  if (!isAdminAuthenticated(cookies)) return unauthorized();

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? '').trim();
  if (!id) {
    return new Response(JSON.stringify({ ok: false, message: 'Skill ID wajib diisi.' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  try {
    const removed = await deleteSkill(id);
    if (!removed) {
      return new Response(JSON.stringify({ ok: false, message: 'Skill tidak ditemukan.' }), {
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
    if (msg === 'DATABASE_URL_NOT_CONFIGURED') {
      return new Response(JSON.stringify({ ok: false, code: 'DB_NOT_CONFIGURED', message: 'DATABASE_URL is not configured.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    console.error('[api/rashqaaa/skills] Delete error:', error);
    return new Response(JSON.stringify({ ok: false, code: 'DB_WRITE_ERROR', message: 'Failed to delete skill.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};
