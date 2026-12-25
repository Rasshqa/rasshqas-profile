import { eq } from 'drizzle-orm';
import { getDatabaseUrl, getDb, getSqlClient } from '../db';
import { siteContent } from '../db/schema';
import { DEFAULT_PORTFOLIO_DATA, type PortfolioData } from '../data/portfolio';

export type ContentSectionKey = keyof PortfolioData;

const VALID_KEYS: ContentSectionKey[] = [
  'profile',
  'services',
  'projects',
  'skills',
  'books',
  'records',
];

export function isValidSectionKey(key: string): key is ContentSectionKey {
  return VALID_KEYS.includes(key as ContentSectionKey);
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getDatabaseUrl());
}

// Ensure tables exist on first write so a fresh Supabase Postgres database works without manual SQL setup.
export async function ensureCmsTables() {
  const sql = getSqlClient();
  if (!sql) return false;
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
  return true;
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
  payload: PortfolioData[K]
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
