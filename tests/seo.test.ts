import { describe, expect, it } from 'vitest';
import type { APIContext } from 'astro';
import { DEFAULT_PORTFOLIO_DATA, DEFAULT_PORTFOLIO_ITEMS } from '../src/data/portfolio';
import { SEO_FAQS, SITE_URL, buildHomeJsonLd } from '../src/lib/seo';
import { GET as getSitemap } from '../src/pages/sitemap.xml';
import { GET as getRobots } from '../src/pages/robots.txt';

describe('SEO helpers', () => {
  it('targets https://www.rasshqa.my.id and ships bilingual FAQs', () => {
    expect(SITE_URL).toBe('https://www.rasshqa.my.id');
    expect(SEO_FAQS.length).toBeGreaterThanOrEqual(4);
    for (const faq of SEO_FAQS) {
      expect(faq.question.id.trim().length).toBeGreaterThan(0);
      expect(faq.question.en.trim().length).toBeGreaterThan(0);
      expect(faq.answer.id.trim().length).toBeGreaterThan(0);
      expect(faq.answer.en.trim().length).toBeGreaterThan(0);
    }
  });

  it('builds a valid Schema.org @graph with Person, ProfessionalService, and FAQPage', () => {
    const ld = buildHomeJsonLd(DEFAULT_PORTFOLIO_DATA, DEFAULT_PORTFOLIO_ITEMS, 'id');
    expect(ld['@context']).toBe('https://schema.org');
    const types = ld['@graph'].map((node) => node['@type']);
    expect(types).toContain('WebSite');
    expect(types).toContain('Person');
    expect(types).toContain('ProfessionalService');
    expect(types).toContain('FAQPage');
    const service = ld['@graph'].find((n) => n['@type'] === 'ProfessionalService');
    expect(service?.name).toContain('Jasa Pembuatan Aplikasi');
  });

  it('generates sitemap.xml and robots.txt aligned to https://www.rasshqa.my.id', async () => {
    const sitemapRes = await getSitemap({} as APIContext);
    expect(sitemapRes.status).toBe(200);
    expect(sitemapRes.headers.get('content-type')).toContain('application/xml');
    const xml = await sitemapRes.text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<loc>https://www.rasshqa.my.id/</loc>');
    expect(xml).toContain('<loc>https://www.rasshqa.my.id/cv</loc>');
    expect(xml).toContain('<loc>https://www.rasshqa.my.id/lab</loc>');
    expect(xml).not.toContain('https://rasshqa.my.id/');

    const robotsRes = await getRobots({} as APIContext);
    expect(robotsRes.status).toBe(200);
    expect(robotsRes.headers.get('content-type')).toContain('text/plain');
    const robots = await robotsRes.text();
    expect(robots).toContain('Sitemap: https://www.rasshqa.my.id/sitemap.xml');
    expect(robots).not.toContain('Sitemap: https://rasshqa.my.id/');
  });
});
