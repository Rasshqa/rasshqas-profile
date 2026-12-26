import type { APIRoute } from 'astro';
import { SITE_URL } from '../lib/seo';

export const prerender = false;

const ROUTES = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/cv', changefreq: 'monthly', priority: '0.8' },
  { path: '/lab', changefreq: 'weekly', priority: '0.7' },
];

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = ROUTES.map(
    (route) => `  <url>
    <loc>${SITE_URL}${route.path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`,
  ).join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
