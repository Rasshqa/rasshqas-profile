import { and, asc, count, eq, type SQL } from 'drizzle-orm';
import { getDb } from '../db';
import { items, type ItemRow } from '../db/schema';
import {
  DEFAULT_PORTFOLIO_ITEMS,
  type ItemType,
  type PortfolioItemRecord,
} from '../data/portfolio';
import { backfillLegacyContentIfEmpty, ensureCmsTables } from './content-store';
import { sanitizePlainText } from './guestbook-store';

export type ItemFilterType = 'ALL' | ItemType;

export interface ListItemsQuery {
  type?: ItemFilterType | string | null;
  page?: number | string | null;
  limit?: number | string | null;
  featured?: boolean | string | null;
}

export interface ListItemsResult {
  items: PortfolioItemRecord[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ItemMutationInput {
  slug?: unknown;
  type?: unknown;
  isFeatured?: unknown;
  titleEn?: unknown;
  titleId?: unknown;
  roleEn?: unknown;
  roleId?: unknown;
  descEn?: unknown;
  descId?: unknown;
  techStack?: unknown;
  thumbUrl?: unknown;
  imageUrl?: unknown;
  liveUrl?: unknown;
  repoUrl?: unknown;
  issuedDate?: unknown;
  sortOrder?: unknown;
}

export function normalizeItemType(raw: unknown): ItemFilterType {
  const upper = String(raw ?? 'ALL').trim().toUpperCase();
  if (upper === 'PROJECT') return 'PROJECT';
  if (upper === 'CERTIFICATE') return 'CERTIFICATE';
  return 'ALL';
}

export function clampItemsLimit(raw: unknown): number {
  if (raw === null || raw === undefined || raw === '') return 16;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 16;
  return Math.min(16, Math.max(1, Math.floor(parsed)));
}

export function clampItemsPage(raw: unknown): number {
  if (raw === null || raw === undefined || raw === '') return 1;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 1;
  return Math.max(1, Math.floor(parsed));
}

export function parseOptionalBoolean(raw: unknown): boolean | undefined {
  if (typeof raw === 'boolean') return raw;
  if (raw === null || raw === undefined || raw === '') return undefined;
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  return undefined;
}

export function sanitizeSafeUrl(raw: unknown): string | null {
  const value = String(raw ?? '').trim();
  if (!value) return null;
  if (value.startsWith('/')) {
    return value.startsWith('//') ? null : value;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeSlug(raw: unknown, fallbackTitle: string): string {
  const candidate = String(raw || fallbackTitle || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
  return candidate;
}

function mapRow(row: ItemRow): PortfolioItemRecord {
  return {
    id: row.id,
    slug: row.slug,
    type: row.type,
    isFeatured: row.isFeatured,
    titleEn: row.titleEn,
    titleId: row.titleId,
    roleEn: row.roleEn,
    roleId: row.roleId,
    descEn: row.descEn,
    descId: row.descId,
    techStack: Array.isArray(row.techStack) ? row.techStack : [],
    thumbUrl: row.thumbUrl ?? null,
    imageUrl: row.imageUrl ?? null,
    liveUrl: row.liveUrl ?? null,
    repoUrl: row.repoUrl ?? null,
    issuedDate: row.issuedDate ?? null,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function filterAndPaginateItems(
  allItems: PortfolioItemRecord[],
  query: ListItemsQuery = {},
): ListItemsResult {
  const type = normalizeItemType(query.type);
  const limit = clampItemsLimit(query.limit);
  const page = clampItemsPage(query.page);
  const featured = parseOptionalBoolean(query.featured);

  const filtered = allItems
    .filter((item) => (type === 'ALL' ? true : item.type === type))
    .filter((item) => (featured === undefined ? true : item.isFeatured === featured))
    .sort(
      (a, b) =>
        a.sortOrder - b.sortOrder ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  const total = filtered.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
  const offset = (page - 1) * limit;

  return {
    items: filtered.slice(offset, offset + limit),
    page,
    limit,
    total,
    totalPages,
  };
}

export function normalizeItemPayload(input: ItemMutationInput) {
  const rawType = String(input.type ?? 'PROJECT').trim().toUpperCase();
  const type: ItemType = rawType === 'CERTIFICATE' ? 'CERTIFICATE' : 'PROJECT';
  const titleEn = sanitizePlainText(input.titleEn, 200);
  const titleId = sanitizePlainText(input.titleId, 200);

  if (!titleEn && !titleId) {
    throw new Error('ITEM_TITLE_REQUIRED');
  }

  const finalTitleEn = titleEn || titleId;
  const finalTitleId = titleId || titleEn;
  const slug = normalizeSlug(input.slug, finalTitleEn);
  if (!slug) {
    throw new Error('ITEM_SLUG_REQUIRED');
  }

  const stackArray = Array.isArray(input.techStack)
    ? input.techStack.map((tag) => sanitizePlainText(tag, 48)).filter(Boolean)
    : String(input.techStack ?? '')
        .split(',')
        .map((tag) => sanitizePlainText(tag, 48))
        .filter(Boolean);

  const issuedDateRaw = sanitizePlainText(input.issuedDate, 32);
  const sortOrderParsed = Number(input.sortOrder);

  return {
    slug,
    type,
    isFeatured: Boolean(input.isFeatured),
    titleEn: finalTitleEn,
    titleId: finalTitleId,
    roleEn: sanitizePlainText(input.roleEn, 160),
    roleId: sanitizePlainText(input.roleId, 160),
    descEn: sanitizePlainText(input.descEn, 4000),
    descId: sanitizePlainText(input.descId, 4000),
    techStack: stackArray,
    thumbUrl: sanitizeSafeUrl(input.thumbUrl),
    imageUrl: sanitizeSafeUrl(input.imageUrl),
    liveUrl: sanitizeSafeUrl(input.liveUrl),
    repoUrl: sanitizeSafeUrl(input.repoUrl),
    issuedDate: issuedDateRaw || null,
    sortOrder: Number.isFinite(sortOrderParsed) ? Math.floor(sortOrderParsed) : 0,
  };
}

export async function listItems(query: ListItemsQuery = {}): Promise<ListItemsResult> {
  const type = normalizeItemType(query.type);
  const limit = clampItemsLimit(query.limit);
  const page = clampItemsPage(query.page);
  const featured = parseOptionalBoolean(query.featured);

  const db = getDb();
  if (!db) {
    return filterAndPaginateItems(DEFAULT_PORTFOLIO_ITEMS, { type, limit, page, featured });
  }

  try {
    await backfillLegacyContentIfEmpty();

    const [{ value: rawTotal }] = await db.select({ value: count() }).from(items);
    if (Number(rawTotal) === 0) {
      return filterAndPaginateItems(DEFAULT_PORTFOLIO_ITEMS, { type, limit, page, featured });
    }

    const conditions: SQL[] = [];
    if (type !== 'ALL') {
      conditions.push(eq(items.type, type));
    }
    if (featured !== undefined) {
      conditions.push(eq(items.isFeatured, featured));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ value: filteredTotal }] = await db
      .select({ value: count() })
      .from(items)
      .where(whereClause);

    const total = Number(filteredTotal);
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    const offset = (page - 1) * limit;

    const rows = await db
      .select()
      .from(items)
      .where(whereClause)
      .orderBy(asc(items.sortOrder), asc(items.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      items: rows.map(mapRow),
      page,
      limit,
      total,
      totalPages,
    };
  } catch {
    return filterAndPaginateItems(DEFAULT_PORTFOLIO_ITEMS, { type, limit, page, featured });
  }
}

export async function listAllItems(type?: ItemFilterType | string | null): Promise<PortfolioItemRecord[]> {
  const normalizedType = normalizeItemType(type);
  const sortFallback = (rows: PortfolioItemRecord[]) =>
    rows
      .filter((item) => (normalizedType === 'ALL' ? true : item.type === normalizedType))
      .sort(
        (a, b) =>
          a.sortOrder - b.sortOrder ||
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );

  const db = getDb();
  if (!db) {
    return sortFallback(DEFAULT_PORTFOLIO_ITEMS);
  }

  try {
    await backfillLegacyContentIfEmpty();

    const [{ value: rawTotal }] = await db.select({ value: count() }).from(items);
    if (Number(rawTotal) === 0) {
      return sortFallback(DEFAULT_PORTFOLIO_ITEMS);
    }

    const whereClause = normalizedType === 'ALL' ? undefined : eq(items.type, normalizedType);
    const rows = await db
      .select()
      .from(items)
      .where(whereClause)
      .orderBy(asc(items.sortOrder), asc(items.createdAt));

    return rows.map(mapRow);
  } catch {
    return sortFallback(DEFAULT_PORTFOLIO_ITEMS);
  }
}

export async function getItemById(id: string): Promise<PortfolioItemRecord | null> {
  const db = getDb();
  if (!db) {
    return DEFAULT_PORTFOLIO_ITEMS.find((item) => item.id === id) ?? null;
  }

  try {
    await ensureCmsTables();
    const [row] = await db.select().from(items).where(eq(items.id, id));
    return row ? mapRow(row) : null;
  } catch {
    return null;
  }
}

export async function createItem(input: ItemMutationInput): Promise<PortfolioItemRecord> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  await ensureCmsTables();
  const data = normalizeItemPayload(input);
  const [inserted] = await db.insert(items).values(data).returning();
  return mapRow(inserted);
}

export async function updateItem(
  id: string,
  input: ItemMutationInput,
): Promise<{ previous: PortfolioItemRecord; updated: PortfolioItemRecord } | null> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  await ensureCmsTables();
  const [existing] = await db.select().from(items).where(eq(items.id, id));
  if (!existing) return null;

  const data = normalizeItemPayload({
    slug: input.slug ?? existing.slug,
    type: input.type ?? existing.type,
    isFeatured: input.isFeatured ?? existing.isFeatured,
    titleEn: input.titleEn ?? existing.titleEn,
    titleId: input.titleId ?? existing.titleId,
    roleEn: input.roleEn ?? existing.roleEn,
    roleId: input.roleId ?? existing.roleId,
    descEn: input.descEn ?? existing.descEn,
    descId: input.descId ?? existing.descId,
    techStack: input.techStack ?? existing.techStack,
    thumbUrl: input.thumbUrl === undefined ? existing.thumbUrl : input.thumbUrl,
    imageUrl: input.imageUrl === undefined ? existing.imageUrl : input.imageUrl,
    liveUrl: input.liveUrl === undefined ? existing.liveUrl : input.liveUrl,
    repoUrl: input.repoUrl === undefined ? existing.repoUrl : input.repoUrl,
    issuedDate: input.issuedDate === undefined ? existing.issuedDate : input.issuedDate,
    sortOrder: input.sortOrder ?? existing.sortOrder,
  });

  const [updated] = await db
    .update(items)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(items.id, id))
    .returning();

  return {
    previous: mapRow(existing),
    updated: mapRow(updated),
  };
}

export async function deleteItem(id: string): Promise<PortfolioItemRecord | null> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  await ensureCmsTables();
  const [deleted] = await db.delete(items).where(eq(items.id, id)).returning();
  return deleted ? mapRow(deleted) : null;
}
