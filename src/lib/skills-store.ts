import { asc, count, eq } from 'drizzle-orm';
import { getDb } from '../db';
import { skills, type SkillRow } from '../db/schema';
import {
  DEFAULT_UNIFIED_SKILLS,
  deriveSkillSymbol,
  type UnifiedSkillRecord,
} from '../data/portfolio';
import { backfillLegacyContentIfEmpty, ensureCmsTables } from './content-store';
import { sanitizePlainText } from './guestbook-store';

export interface SkillMutationInput {
  id?: unknown;
  name?: unknown;
  symbol?: unknown;
  atomicNumber?: unknown;
  level?: unknown;
  categoryEn?: unknown;
  categoryId?: unknown;
  summaryEn?: unknown;
  summaryId?: unknown;
  iconKey?: unknown;
  capLabel?: unknown;
  hotkey?: unknown;
  status?: unknown;
  capBg?: unknown;
  capText?: unknown;
  sortOrder?: unknown;
}

function mapRow(row: SkillRow): UnifiedSkillRecord {
  return {
    id: row.id,
    name: row.name,
    symbol: row.symbol,
    atomicNumber: row.atomicNumber,
    level: row.level ?? null,
    categoryEn: row.categoryEn,
    categoryId: row.categoryId,
    summaryEn: row.summaryEn,
    summaryId: row.summaryId,
    iconKey: row.iconKey,
    capLabel: row.capLabel,
    hotkey: row.hotkey,
    status: row.status === 'learning' ? 'learning' : 'core',
    capBg: row.capBg,
    capText: row.capText,
    sortOrder: row.sortOrder,
  };
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  const value = String(raw ?? '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(value) ? value : fallback;
}

export function normalizeSkillPayload(input: SkillMutationInput): UnifiedSkillRecord {
  const name = sanitizePlainText(input.name, 100);
  const id = sanitizePlainText(input.id || name, 64)
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (!id || !name) {
    throw new Error('SKILL_ID_AND_NAME_REQUIRED');
  }

  const atomicNumber = Number(input.atomicNumber);
  if (!Number.isInteger(atomicNumber) || atomicNumber <= 0) {
    throw new Error('SKILL_ATOMIC_NUMBER_INVALID');
  }

  let level: number | null = null;
  if (input.level !== null && input.level !== undefined && input.level !== '') {
    const parsedLevel = Number(input.level);
    if (!Number.isInteger(parsedLevel) || parsedLevel < 1 || parsedLevel > 100) {
      throw new Error('SKILL_LEVEL_INVALID');
    }
    level = parsedLevel;
  }

  const symbol = sanitizePlainText(input.symbol, 8) || deriveSkillSymbol(id, name);
  const categoryEn = sanitizePlainText(input.categoryEn || input.categoryId || 'Tool', 80);
  const categoryId = sanitizePlainText(input.categoryId || input.categoryEn || 'Alat', 80);
  const sortOrderParsed = Number(input.sortOrder);

  return {
    id,
    name,
    symbol,
    atomicNumber,
    level,
    categoryEn,
    categoryId,
    summaryEn: sanitizePlainText(input.summaryEn, 1000),
    summaryId: sanitizePlainText(input.summaryId, 1000),
    iconKey: sanitizePlainText(input.iconKey || id, 64) || id,
    capLabel: sanitizePlainText(input.capLabel || id.toUpperCase(), 16) || id.toUpperCase(),
    hotkey: sanitizePlainText(input.hotkey, 8),
    status: input.status === 'learning' ? 'learning' : 'core',
    capBg: sanitizeHexColor(input.capBg, '#1c2224'),
    capText: sanitizeHexColor(input.capText, '#e4e2d0'),
    sortOrder: Number.isFinite(sortOrderParsed) ? Math.floor(sortOrderParsed) : 0,
  };
}

export async function listSkills(): Promise<UnifiedSkillRecord[]> {
  const db = getDb();
  if (!db) {
    return [...DEFAULT_UNIFIED_SKILLS].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.atomicNumber - b.atomicNumber,
    );
  }

  try {
    await backfillLegacyContentIfEmpty();

    const [{ value: rawTotal }] = await db.select({ value: count() }).from(skills);
    if (Number(rawTotal) === 0) {
      return [...DEFAULT_UNIFIED_SKILLS].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.atomicNumber - b.atomicNumber,
      );
    }

    const rows = await db
      .select()
      .from(skills)
      .orderBy(asc(skills.sortOrder), asc(skills.atomicNumber));
    return rows.map(mapRow);
  } catch {
    return [...DEFAULT_UNIFIED_SKILLS].sort(
      (a, b) => a.sortOrder - b.sortOrder || a.atomicNumber - b.atomicNumber,
    );
  }
}

export async function upsertSkill(input: SkillMutationInput): Promise<UnifiedSkillRecord> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  await ensureCmsTables();
  const data = normalizeSkillPayload(input);

  const [existing] = await db.select().from(skills).where(eq(skills.id, data.id));
  if (existing) {
    const [updated] = await db
      .update(skills)
      .set(data)
      .where(eq(skills.id, data.id))
      .returning();
    return mapRow(updated);
  }

  const [inserted] = await db.insert(skills).values(data).returning();
  return mapRow(inserted);
}

export async function deleteSkill(id: string): Promise<boolean> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  await ensureCmsTables();
  const deleted = await db
    .delete(skills)
    .where(eq(skills.id, id))
    .returning({ id: skills.id });
  return deleted.length > 0;
}
