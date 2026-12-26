import { beforeEach, describe, expect, it } from 'vitest';
import type { APIContext } from 'astro';
import { DEFAULT_PORTFOLIO_ITEMS, type PortfolioItemRecord } from '../src/data/portfolio';
import { ContentValidationError, sanitizeContentSectionPayload } from '../src/lib/content-store';
import { sanitizePlainText } from '../src/lib/guestbook-store';
import { filterAndPaginateItems } from '../src/lib/items-store';
import { resetInMemoryRateLimits } from '../src/lib/rate-limit';
import { sanitizeEmail, sanitizeSafeUrl } from '../src/lib/url';
import { GET as getItems } from '../src/pages/api/items';
import { GET as getSkills } from '../src/pages/api/skills';
import { GET as getGuestbook, GUESTBOOK_RATE_LIMIT, POST as postGuestbook } from '../src/pages/api/guestbook';

function makeContext(urlString: string, init?: RequestInit): APIContext {
  const request = new Request(urlString, init);
  return {
    request,
    url: new URL(urlString),
  } as unknown as APIContext;
}

beforeEach(() => {
  delete process.env.DATABASE_URL;
  resetInMemoryRateLimits();
});

describe('public APIs and filtering helpers', () => {
  it('enforces 1 <= limit <= 16 and filters by type/featured on /api/items', async () => {
    const res = await getItems(makeContext('https://example.com/api/items?type=PROJECT&limit=999&page=1'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.limit).toBe(16);
    const expectedProjects = DEFAULT_PORTFOLIO_ITEMS.filter((item) => item.type === 'PROJECT');
    const expectedCerts = DEFAULT_PORTFOLIO_ITEMS.filter((item) => item.type === 'CERTIFICATE');
    expect(body.items.length).toBe(expectedProjects.length);
    expect(body.items.every((item: PortfolioItemRecord) => item.type === 'PROJECT')).toBe(true);

    const certRes = await getItems(makeContext('https://example.com/api/items?type=CERTIFICATE&limit=0'));
    const certBody = await certRes.json();
    expect(certBody.limit).toBe(1);
    expect(certBody.total).toBe(expectedCerts.length);
    expect(certBody.items).toHaveLength(1);
    expect(certBody.items[0].type).toBe('CERTIFICATE');
  });

  it('paginates batches cleanly with a hard 16-card cap', () => {
    const manyItems: PortfolioItemRecord[] = Array.from({ length: 20 }, (_, i) => ({
      ...DEFAULT_PORTFOLIO_ITEMS[0],
      id: `id-${i + 1}`,
      slug: `item-${i + 1}`,
      type: i % 5 === 0 ? 'CERTIFICATE' : 'PROJECT',
      isFeatured: i < 3,
      sortOrder: i,
    }));

    const page1 = filterAndPaginateItems(manyItems, { type: 'ALL', page: 1, limit: 50 });
    expect(page1.limit).toBe(16);
    expect(page1.items.length).toBe(16);
    expect(page1.total).toBe(20);
    expect(page1.totalPages).toBe(2);

    const page2 = filterAndPaginateItems(manyItems, { type: 'ALL', page: 2, limit: 16 });
    expect(page2.items.length).toBe(4);

    const certs = filterAndPaginateItems(manyItems, { type: 'CERTIFICATE', limit: 16 });
    expect(certs.total).toBe(4);
    expect(certs.items.every((item) => item.type === 'CERTIFICATE')).toBe(true);

    const featured = filterAndPaginateItems(manyItems, { featured: 'true', limit: 16 });
    expect(featured.total).toBe(3);
  });

  it('serves unified skills with nullable level (never fabricated) from /api/skills', async () => {
    const res = await getSkills(makeContext('https://example.com/api/skills'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.skills.length).toBe(16);
    expect(body.skills[0]).toMatchObject({
      atomicNumber: 1,
      level: null,
    });
  });

  it('returns empty array on GET /api/guestbook when DATABASE_URL is absent', async () => {
    const res = await getGuestbook(makeContext('https://example.com/api/guestbook?limit=50'));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true, entries: [] });
  });

  it('strips HTML tags, script blocks, and control characters cleanly', () => {
    const dirty = '  <script>alert(1)</script><b>Halo</b>\u0000\u0007   <img src=x onerror=alert(2)> Dunia!  ';
    expect(sanitizePlainText(dirty, 80)).toBe('Halo Dunia!');
    expect(sanitizePlainText('a'.repeat(120), 80)).toHaveLength(80);
  });

  it('validates XSS-empty guestbook submissions with 400 and unconfigured DB with 503', async () => {
    const xssEmpty = await postGuestbook(
      makeContext('https://example.com/api/guestbook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.10',
        },
        body: JSON.stringify({
          name: '<script>alert(1)</script>',
          message: 'Hello from Basement',
        }),
      }),
    );
    expect(xssEmpty.status).toBe(400);

    const noDb = await postGuestbook(
      makeContext('https://example.com/api/guestbook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': '203.0.113.11',
        },
        body: JSON.stringify({
          name: 'Visitor',
          message: 'Cool lab world!',
        }),
      }),
    );
    expect(noDb.status).toBe(503);
  });

  it('rate limits repeated POST /api/guestbook calls per IP with 429', async () => {
    const ip = '198.51.100.42';
    for (let i = 0; i < GUESTBOOK_RATE_LIMIT; i++) {
      const res = await postGuestbook(
        makeContext('https://example.com/api/guestbook', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-forwarded-for': ip,
          },
          body: JSON.stringify({
            name: 'Tester',
            message: `Message ${i + 1}`,
          }),
        }),
      );
      expect(res.status).toBe(503);
    }

    const limited = await postGuestbook(
      makeContext('https://example.com/api/guestbook', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': ip,
        },
        body: JSON.stringify({
          name: 'Tester',
          message: 'One too many',
        }),
      }),
    );
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('sanitizes safe URLs and rejects javascript:, data:, and protocol-relative URLs in site_content', () => {
    expect(sanitizeSafeUrl('https://example.com/demo')).toBe('https://example.com/demo');
    expect(sanitizeSafeUrl('/images/cover.webp')).toBe('/images/cover.webp');
    expect(sanitizeSafeUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeSafeUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeSafeUrl('//evil.example/x.js')).toBeNull();
    expect(sanitizeEmail('not-an-email')).toBeNull();
    expect(sanitizeEmail('hello@example.com')).toBe('hello@example.com');

    expect(() =>
      sanitizeContentSectionPayload(
        'basement',
        { hologramCutoutUrl: 'javascript:alert(1)' },
        { strict: true },
      ),
    ).toThrow(ContentValidationError);

    expect(() =>
      sanitizeContentSectionPayload(
        'profile',
        { contacts: { email: 'bad-email' } },
        { strict: true },
      ),
    ).toThrow(ContentValidationError);

    const relaxed = sanitizeContentSectionPayload(
      'records',
      [{ docLinkUrl: 'javascript:alert(1)', docImageUrl: 'data:image/svg+xml,<svg/>' }],
      { strict: false },
    );
    expect(relaxed[0].docLinkUrl).toBeUndefined();
    expect(relaxed[0].docImageUrl).toBeUndefined();

    const labSanitized = sanitizeContentSectionPayload(
      'lab',
      {
        superlabBadge: '  L1 - LAB UTAMA  ',
        basementNeonTitle: 'RASHQA BASEMENT',
        stations: {
          arcade: {
            label: { id: 'Mesin Game', en: 'Arcade' },
            actionHint: { id: 'Main sekarang', en: 'Play now' },
          },
        },
      },
      { strict: true },
    );
    expect(labSanitized.superlabBadge).toBe('L1 - LAB UTAMA');
    expect(labSanitized.basementNeonTitle).toBe('RASHQA BASEMENT');
    expect(labSanitized.stations.arcade.label.id).toBe('Mesin Game');
    expect(labSanitized.stations.reactor.label.en).toBe('Reactor Core');
  });
});
