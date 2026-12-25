import type { APIRoute } from 'astro';
import { listSkills } from '../../lib/skills-store';

export const prerender = false;

export const GET: APIRoute = async () => {
  const skills = await listSkills();

  return new Response(JSON.stringify({ ok: true, skills }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
