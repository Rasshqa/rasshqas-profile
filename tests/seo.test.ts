import { describe, expect, it } from 'vitest';
import { DEFAULT_PORTFOLIO_DATA, DEFAULT_PORTFOLIO_ITEMS } from '../src/data/portfolio';
import { SEO_FAQS, SITE_URL, buildHomeJsonLd } from '../src/lib/seo';

describe('SEO helpers', () => {
  it('targets https://rasshqa.my.id and ships bilingual FAQs', () => {
    expect(SITE_URL).toBe('https://rasshqa.my.id');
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
});
