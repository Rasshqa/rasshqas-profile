import type { APIRoute } from 'astro';
import { listItems } from '../../lib/items-store';

export const prerender = false;

export const GET: APIRoute = async ({ url }) => {
  const type = url.searchParams.get('type') ?? 'ALL';
  const page = url.searchParams.get('page') ?? '1';
  const limit = url.searchParams.get('limit') ?? '16';
  const featured = url.searchParams.get('featured');

  const result = await listItems({ type, page, limit, featured });

  return new Response(JSON.stringify({ ok: true, ...result }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
