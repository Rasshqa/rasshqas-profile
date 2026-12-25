import { count, eq } from 'drizzle-orm';
import { getDatabaseUrl, getDb, getSqlClient } from '../db';
import { items, siteContent, skills } from '../db/schema';
import {
  DEFAULT_PORTFOLIO_DATA,
  deriveSkillSymbol,
  type PortfolioData,
  type ProjectEntry,
  type SkillItem,
} from '../data/portfolio';

export type ContentSectionKey = keyof PortfolioData;

export const VALID_KEYS: ContentSectionKey[] = [
  'profile',
  'services',
  'projects',
  'skills',
  'books',
  'records',
  'basement',
];

export const ADMIN_EDITABLE_CONTENT_KEYS: ContentSectionKey[] = [
  'profile',
  'services',
  'books',
  'records',
  'basement',
];

export function isValidSectionKey(key: string): key is ContentSectionKey {
  return VALID_KEYS.includes(key as ContentSectionKey);
}

export function isAdminEditableContentKey(key: string): key is ContentSectionKey {
  return ADMIN_EDITABLE_CONTENT_KEYS.includes(key as ContentSectionKey);
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

// Ensure enum and tables exist idempotently so fresh Postgres databases work without manual SQL.
export async function ensureCmsTables(): Promise<boolean> {
  const sql = getSqlClient();
  if (!sql) return false;

  await sql`
    DO $$ BEGIN
      CREATE TYPE item_type AS ENUM ('PROJECT', 'CERTIFICATE');
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END $$;
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS site_content (
      section_key VARCHAR(64) PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS project_inquiries (
      id SERIAL PRIMARY KEY,
      client_name VARCHAR(140) NOT NULL,
      client_email VARCHAR(180) NOT NULL,
      company_or_org VARCHAR(160),
      service_type VARCHAR(100) NOT NULL,
      timeline_target VARCHAR(100),
      project_summary TEXT NOT NULL,
      preferred_locale VARCHAR(10) NOT NULL DEFAULT 'id',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS items (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      slug VARCHAR(120) NOT NULL UNIQUE,
      type item_type NOT NULL DEFAULT 'PROJECT',
      is_featured BOOLEAN NOT NULL DEFAULT FALSE,
      title_en VARCHAR(200) NOT NULL,
      title_id VARCHAR(200) NOT NULL,
      role_en VARCHAR(160) NOT NULL DEFAULT '',
      role_id VARCHAR(160) NOT NULL DEFAULT '',
      desc_en TEXT NOT NULL DEFAULT '',
      desc_id TEXT NOT NULL DEFAULT '',
      tech_stack TEXT[] NOT NULL DEFAULT '{}'::text[],
      thumb_url TEXT,
      image_url TEXT,
      live_url TEXT,
      repo_url TEXT,
      issued_date VARCHAR(32),
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS skills (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      symbol VARCHAR(8) NOT NULL,
      atomic_number INTEGER NOT NULL UNIQUE,
      level INTEGER,
      category_en VARCHAR(80) NOT NULL,
      category_id VARCHAR(80) NOT NULL,
      summary_en TEXT NOT NULL DEFAULT '',
      summary_id TEXT NOT NULL DEFAULT '',
      icon_key VARCHAR(64) NOT NULL,
      cap_label VARCHAR(16) NOT NULL,
      hotkey VARCHAR(8) NOT NULL,
      status VARCHAR(16) NOT NULL DEFAULT 'core',
      cap_bg VARCHAR(16) NOT NULL,
      cap_text VARCHAR(16) NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS guestbook (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(80) NOT NULL,
      message VARCHAR(500) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS rate_limit_hits (
      id SERIAL PRIMARY KEY,
      bucket_key VARCHAR(120) NOT NULL,
      ip_hash VARCHAR(64) NOT NULL,
      hit_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_rate_limit_hits_lookup
    ON rate_limit_hits (bucket_key, ip_hash, hit_at)
  `;

  return true;
}

// One-time idempotent backfill from legacy site_content.projects/skills ONLY when target tables are empty.
export async function backfillLegacyContentIfEmpty(): Promise<{
  itemsBackfilled: number;
  skillsBackfilled: number;
}> {
  const db = getDb();
  if (!db) {
    return { itemsBackfilled: 0, skillsBackfilled: 0 };
  }

  await ensureCmsTables();

  let itemsBackfilled = 0;
  let skillsBackfilled = 0;

  const [{ value: itemsCount }] = await db.select({ value: count() }).from(items);
  if (Number(itemsCount) === 0) {
    const [legacyProjectsRow] = await db
      .select({ payload: siteContent.payload })
      .from(siteContent)
      .where(eq(siteContent.sectionKey, 'projects'));

    const legacyProjects = Array.isArray(legacyProjectsRow?.payload)
      ? (legacyProjectsRow.payload as ProjectEntry[])
      : [];

    if (legacyProjects.length > 0) {
      const seenSlugs = new Set<string>();
      const rowsToInsert = legacyProjects
        .map((proj, index) => {
          const baseSlug = String(proj.slug || `project-${index + 1}`)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9-]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 110);
          const slug = baseSlug || `project-${index + 1}`;
          if (seenSlugs.has(slug)) return null;
          seenSlugs.add(slug);

          return {
            slug,
            type: 'PROJECT' as const,
            isFeatured: index < 4,
            titleEn: String(proj.title?.en || proj.title?.id || slug).slice(0, 200),
            titleId: String(proj.title?.id || proj.title?.en || slug).slice(0, 200),
            roleEn: String(proj.role?.en || proj.role?.id || '').slice(0, 160),
            roleId: String(proj.role?.id || proj.role?.en || '').slice(0, 160),
            descEn: String(proj.summary?.en || proj.summary?.id || ''),
            descId: String(proj.summary?.id || proj.summary?.en || ''),
            techStack: Array.isArray(proj.stack) ? proj.stack.map(String) : [],
            thumbUrl: null,
            imageUrl: null,
            liveUrl: proj.liveUrl ? String(proj.liveUrl) : null,
            repoUrl: proj.repoUrl ? String(proj.repoUrl) : null,
            issuedDate: null,
            sortOrder: index,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null);

      if (rowsToInsert.length > 0) {
        const inserted = await db
          .insert(items)
          .values(rowsToInsert)
          .onConflictDoNothing({ target: items.slug })
          .returning({ id: items.id });
        itemsBackfilled = inserted.length;
      }
    }
  }

  const [{ value: skillsCount }] = await db.select({ value: count() }).from(skills);
  if (Number(skillsCount) === 0) {
    const [legacySkillsRow] = await db
      .select({ payload: siteContent.payload })
      .from(siteContent)
      .where(eq(siteContent.sectionKey, 'skills'));

    const legacySkills = Array.isArray(legacySkillsRow?.payload)
      ? (legacySkillsRow.payload as SkillItem[])
      : [];

    if (legacySkills.length > 0) {
      const seenIds = new Set<string>();
      const rowsToInsert = legacySkills
        .map((skill, index) => {
          const id = String(skill.id || `skill-${index + 1}`)
            .trim()
            .toLowerCase()
            .slice(0, 64);
          if (!id || seenIds.has(id)) return null;
          seenIds.add(id);

          return {
            id,
            name: String(skill.name || id).slice(0, 100),
            symbol: deriveSkillSymbol(id, String(skill.name || id)).slice(0, 8),
            atomicNumber: index + 1,
            level: null,
            categoryEn: String(skill.category?.en || skill.category?.id || 'Tool').slice(0, 80),
            categoryId: String(skill.category?.id || skill.category?.en || 'Alat').slice(0, 80),
            summaryEn: String(skill.summary?.en || skill.summary?.id || ''),
            summaryId: String(skill.summary?.id || skill.summary?.en || ''),
            iconKey: String(skill.iconKey || id).slice(0, 64),
            capLabel: String(skill.capLabel || id.toUpperCase()).slice(0, 16),
            hotkey: String(skill.hotkey || '').slice(0, 8),
            status: skill.status === 'learning' ? 'learning' : 'core',
            capBg: String(skill.capBg || '#1c2224').slice(0, 16),
            capText: String(skill.capText || '#e4e2d0').slice(0, 16),
            sortOrder: index,
          };
        })
        .filter((row): row is NonNullable<typeof row> => row !== null);

      if (rowsToInsert.length > 0) {
        const inserted = await db
          .insert(skills)
          .values(rowsToInsert)
          .onConflictDoNothing()
          .returning({ id: skills.id });
        skillsBackfilled = inserted.length;
      }
    }
  }

  return { itemsBackfilled, skillsBackfilled };
}

export async function loadPortfolioData(): Promise<PortfolioData> {
  const db = getDb();
  if (!db) return DEFAULT_PORTFOLIO_DATA;

  try {
    const rows = await db.select().from(siteContent);
    if (!rows.length) return DEFAULT_PORTFOLIO_DATA;

    const merged: PortfolioData = {
      profile: { ...DEFAULT_PORTFOLIO_DATA.profile },
      services: [...DEFAULT_PORTFOLIO_DATA.services],
      projects: [...DEFAULT_PORTFOLIO_DATA.projects],
      skills: [...DEFAULT_PORTFOLIO_DATA.skills],
      books: [...DEFAULT_PORTFOLIO_DATA.books],
      records: [...DEFAULT_PORTFOLIO_DATA.records],
      basement: { ...DEFAULT_PORTFOLIO_DATA.basement },
    };

    for (const row of rows) {
      if (isValidSectionKey(row.sectionKey) && row.payload) {
        (merged as unknown as Record<string, unknown>)[row.sectionKey] = row.payload;
      }
    }

    return merged;
  } catch {
    return DEFAULT_PORTFOLIO_DATA;
  }
}

export async function savePortfolioSection<K extends ContentSectionKey>(
  key: K,
  payload: PortfolioData[K],
): Promise<void> {
  await ensureCmsTables();
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  const existing = await db
    .select({ sectionKey: siteContent.sectionKey })
    .from(siteContent)
    .where(eq(siteContent.sectionKey, key));

  if (existing.length > 0) {
    await db
      .update(siteContent)
      .set({ payload: payload as unknown as Record<string, unknown>, updatedAt: new Date() })
      .where(eq(siteContent.sectionKey, key));
  } else {
    await db.insert(siteContent).values({
      sectionKey: key,
      payload: payload as unknown as Record<string, unknown>,
      updatedAt: new Date(),
    });
  }
}
