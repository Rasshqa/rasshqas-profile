import { desc, eq } from 'drizzle-orm';
import { getDb } from '../db';
import { guestbook } from '../db/schema';
import type { GuestbookRecord } from '../data/portfolio';
import { ensureCmsTables } from './content-store';

export function sanitizePlainText(input: unknown, maxLen: number): string {
  const raw = String(input ?? '');
  const withoutBlocks = raw
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
  const withoutTags = withoutBlocks.replace(/<[^>]*>/g, '');
  const withoutControl = withoutTags.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  return withoutControl.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, maxLen);
}

export function clampGuestbookLimit(raw: string | number | null | undefined): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 50;
  return Math.min(100, Math.max(1, Math.floor(parsed)));
}

export async function listGuestbook(limit = 50): Promise<GuestbookRecord[]> {
  const safeLimit = clampGuestbookLimit(limit);
  const db = getDb();
  if (!db) return [];

  try {
    await ensureCmsTables();
    const rows = await db
      .select()
      .from(guestbook)
      .orderBy(desc(guestbook.createdAt))
      .limit(safeLimit);
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      message: row.message,
      createdAt: row.createdAt,
    }));
  } catch {
    return [];
  }
}

export async function createGuestbookEntry(input: {
  name: unknown;
  message: unknown;
}): Promise<GuestbookRecord> {
  const name = sanitizePlainText(input.name, 80);
  const message = sanitizePlainText(input.message, 500);

  if (name.length < 1) {
    throw new Error('INVALID_GUESTBOOK_NAME');
  }
  if (message.length < 1) {
    throw new Error('INVALID_GUESTBOOK_MESSAGE');
  }

  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  await ensureCmsTables();
  const [inserted] = await db
    .insert(guestbook)
    .values({ name, message })
    .returning();

  return {
    id: inserted.id,
    name: inserted.name,
    message: inserted.message,
    createdAt: inserted.createdAt,
  };
}

export async function deleteGuestbookEntry(id: string): Promise<boolean> {
  const db = getDb();
  if (!db) {
    throw new Error('DATABASE_URL_NOT_CONFIGURED');
  }

  await ensureCmsTables();
  const deleted = await db
    .delete(guestbook)
    .where(eq(guestbook.id, id))
    .returning({ id: guestbook.id });

  return deleted.length > 0;
}
