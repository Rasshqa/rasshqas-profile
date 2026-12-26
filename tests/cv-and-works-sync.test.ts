import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { PortfolioItemRecord } from '../src/data/portfolio';
import { listAllItems } from '../src/lib/items-store';
import {
  formatIssuedDate,
  getLocalizedItemText,
  hasExplicitSkillLevel,
  selectFeaturedProjects,
  splitItemsByType,
} from '../src/lib/pro-sync';

function makeItem(overrides: Partial<PortfolioItemRecord>): PortfolioItemRecord {
  const now = new Date('2026-06-01T00:00:00.000Z');
  return {
    id: overrides.id ?? 'id-1',
    slug: overrides.slug ?? 'slug-1',
    type: overrides.type ?? 'PROJECT',
    isFeatured: overrides.isFeatured ?? false,
    titleEn: overrides.titleEn ?? 'Sample Title',
    titleId: overrides.titleId ?? 'Judul Contoh',
    roleEn: overrides.roleEn ?? 'Developer',
    roleId: overrides.roleId ?? 'Pengembang',
    descEn: overrides.descEn ?? 'English description',
    descId: overrides.descId ?? 'Deskripsi Indonesia',
    techStack: overrides.techStack ?? ['TypeScript'],
    thumbUrl: overrides.thumbUrl ?? null,
    imageUrl: overrides.imageUrl ?? null,
    liveUrl: overrides.liveUrl ?? null,
    repoUrl: overrides.repoUrl ?? null,
    issuedDate: overrides.issuedDate ?? null,
    sortOrder: overrides.sortOrder ?? 0,
    createdAt: overrides.createdAt ?? now,
    updatedAt: overrides.updatedAt ?? now,
  };
}

describe('pro-sync helpers for / and /cv', () => {
  const originalDbUrl = process.env.DATABASE_URL;

  afterEach(() => {
    if (originalDbUrl === undefined) {
      delete process.env.DATABASE_URL;
    } else {
      process.env.DATABASE_URL = originalDbUrl;
    }
  });

  it('splits PROJECT and CERTIFICATE items and handles zero certificates cleanly', () => {
    const project = makeItem({ id: 'p1', type: 'PROJECT' });
    const onlyProjects = splitItemsByType([project]);
    expect(onlyProjects.projects).toHaveLength(1);
    expect(onlyProjects.certificates).toEqual([]);

    const cert = makeItem({ id: 'c1', type: 'CERTIFICATE', isFeatured: true });
    const mixed = splitItemsByType([project, cert]);
    expect(mixed.projects.map((item) => item.id)).toEqual(['p1']);
    expect(mixed.certificates.map((item) => item.id)).toEqual(['c1']);
  });

  it('selects featured PROJECT items and ignores featured CERTIFICATE items', () => {
    const items = [
      makeItem({ id: 'p1', type: 'PROJECT', isFeatured: false }),
      makeItem({ id: 'p2', type: 'PROJECT', isFeatured: true }),
      makeItem({ id: 'c1', type: 'CERTIFICATE', isFeatured: true }),
      makeItem({ id: 'p3', type: 'PROJECT', isFeatured: true }),
    ];

    expect(selectFeaturedProjects(items).map((item) => item.id)).toEqual(['p2', 'p3']);
  });

  it('falls back to the first 4 PROJECT items when none are featured', () => {
    const items = [
      makeItem({ id: 'c1', type: 'CERTIFICATE', isFeatured: true }),
      makeItem({ id: 'p1', type: 'PROJECT' }),
      makeItem({ id: 'p2', type: 'PROJECT' }),
      makeItem({ id: 'p3', type: 'PROJECT' }),
      makeItem({ id: 'p4', type: 'PROJECT' }),
      makeItem({ id: 'p5', type: 'PROJECT' }),
    ];

    expect(selectFeaturedProjects(items, 4).map((item) => item.id)).toEqual([
      'p1',
      'p2',
      'p3',
      'p4',
    ]);
  });

  it('caps featured PROJECT items at fallbackCount (<= 4) to keep /cv compact', () => {
    const items = Array.from({ length: 6 }, (_, i) =>
      makeItem({ id: `f${i + 1}`, type: 'PROJECT', isFeatured: true }),
    );
    expect(selectFeaturedProjects(items, 4).map((item) => item.id)).toEqual([
      'f1',
      'f2',
      'f3',
      'f4',
    ]);
  });

  it('never treats null or out-of-range skill levels as displayable scores', () => {
    expect(hasExplicitSkillLevel(null)).toBe(false);
    expect(hasExplicitSkillLevel(undefined)).toBe(false);
    expect(hasExplicitSkillLevel(0)).toBe(false);
    expect(hasExplicitSkillLevel(101)).toBe(false);
    expect(hasExplicitSkillLevel(Number.NaN)).toBe(false);
    expect(hasExplicitSkillLevel(1)).toBe(true);
    expect(hasExplicitSkillLevel(85)).toBe(true);
    expect(hasExplicitSkillLevel(100)).toBe(true);
  });

  it('resolves bilingual item text with safe fallback and formats ISO issued dates', () => {
    const item = makeItem({ titleEn: 'English Only', titleId: '', roleEn: '', roleId: 'Peran' });
    expect(getLocalizedItemText(item, 'title', 'id')).toBe('English Only');
    expect(getLocalizedItemText(item, 'role', 'en')).toBe('Peran');
    expect(getLocalizedItemText(item, 'desc', 'id')).toBe('Deskripsi Indonesia');

    expect(formatIssuedDate(null, 'en')).toBeNull();
    expect(formatIssuedDate('  ', 'id')).toBeNull();
    expect(formatIssuedDate('2026-05-14', 'en')).toContain('2026');
    expect(formatIssuedDate('2026-05', 'id')).toContain('2026');
  });

  it('loads unified seed defaults via listAllItems when DATABASE_URL is absent', async () => {
    delete process.env.DATABASE_URL;
    const projects = await listAllItems('PROJECT');
    expect(projects.length).toBeGreaterThanOrEqual(4);
    expect(projects.every((item) => item.type === 'PROJECT')).toBe(true);

    const certs = await listAllItems('CERTIFICATE');
    expect(certs).toHaveLength(9);
    expect(certs.every((item) => item.type === 'CERTIFICATE' && Boolean(item.imageUrl))).toBe(true);
  });

  it('keeps /, /cv, and LabGateways free of zustand and /lab module imports', () => {
    const root = resolve(process.cwd());
    const proFiles = [
      'src/components/LabGateways.tsx',
      'src/components/WorksAndGithubScene.tsx',
      'src/components/StackScene.tsx',
      'src/components/PrintableCv.tsx',
      'src/components/HeroScene.tsx',
      'src/components/SiteHeader.tsx',
      'src/components/ContactScene.tsx',
      'src/pages/index.astro',
      'src/pages/cv.astro',
    ];

    for (const rel of proFiles) {
      const content = readFileSync(resolve(root, rel), 'utf8');
      expect(content, rel).not.toMatch(/from\s+['"]zustand['"]/);
      expect(content, rel).not.toMatch(/from\s+['"][^'"]*\/lab(\/[^'"]*)?['"]/);
    }

    const gatewaySource = readFileSync(resolve(root, 'src/components/LabGateways.tsx'), 'utf8');
    expect(gatewaySource).not.toMatch(/from\s+['"]three['"]/);
    expect(gatewaySource).not.toMatch(/from\s+['"]@react-three\//);
  });
});
