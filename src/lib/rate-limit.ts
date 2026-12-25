import { createHash } from 'node:crypto';
import { and, count, eq, gte, lt } from 'drizzle-orm';
import { getDb } from '../db';
import { rateLimitHits } from '../db/schema';
import { ensureCmsTables } from './content-store';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const memoryBuckets = new Map<string, number[]>();

export function resetInMemoryRateLimits() {
  memoryBuckets.clear();
}

export function getClientIp(request: Request): string {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  return 'unknown';
}

export function hashClientIp(ip: string): string {
  const salt =
    process.env.ADMIN_SESSION_SECRET ||
    import.meta.env?.ADMIN_SESSION_SECRET ||
    'rashqa-rate-limit-salt';
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

function checkMemoryRateLimit(
  bucketKey: string,
  ipHash: string,
  limit: number,
  windowMs: number,
  nowMs: number,
): RateLimitResult {
  const key = `${bucketKey}:${ipHash}`;
  const cutoff = nowMs - windowMs;
  const hits = (memoryBuckets.get(key) ?? []).filter((ts) => ts >= cutoff);

  if (hits.length >= limit) {
    memoryBuckets.set(key, hits);
    const oldest = hits[0] ?? nowMs;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  hits.push(nowMs);
  memoryBuckets.set(key, hits);
  return {
    allowed: true,
    remaining: Math.max(0, limit - hits.length),
    retryAfterSeconds: 0,
  };
}

export async function checkRateLimit(opts: {
  bucket: string;
  request: Request;
  limit: number;
  windowMs: number;
  nowMs?: number;
  forceMemory?: boolean;
}): Promise<RateLimitResult> {
  const nowMs = opts.nowMs ?? Date.now();
  const ipHash = hashClientIp(getClientIp(opts.request));

  if (opts.forceMemory || process.env.NODE_ENV === 'test') {
    return checkMemoryRateLimit(opts.bucket, ipHash, opts.limit, opts.windowMs, nowMs);
  }

  const db = getDb();
  if (!db) {
    return checkMemoryRateLimit(opts.bucket, ipHash, opts.limit, opts.windowMs, nowMs);
  }

  try {
    await ensureCmsTables();
    const since = new Date(nowMs - opts.windowMs);

    // Opportunistically prune old rows for this bucket.
    await db
      .delete(rateLimitHits)
      .where(and(eq(rateLimitHits.bucketKey, opts.bucket), lt(rateLimitHits.hitAt, since)));

    const [{ value }] = await db
      .select({ value: count() })
      .from(rateLimitHits)
      .where(
        and(
          eq(rateLimitHits.bucketKey, opts.bucket),
          eq(rateLimitHits.ipHash, ipHash),
          gte(rateLimitHits.hitAt, since),
        ),
      );

    const current = Number(value);
    if (current >= opts.limit) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil(opts.windowMs / 1000)),
      };
    }

    await db.insert(rateLimitHits).values({
      bucketKey: opts.bucket,
      ipHash,
      hitAt: new Date(nowMs),
    });

    return {
      allowed: true,
      remaining: Math.max(0, opts.limit - current - 1),
      retryAfterSeconds: 0,
    };
  } catch {
    return checkMemoryRateLimit(opts.bucket, ipHash, opts.limit, opts.windowMs, nowMs);
  }
}
