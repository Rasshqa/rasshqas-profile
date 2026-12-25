import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import * as schema from './schema';

let cachedUrl: string | null = null;
let cachedClient: ReturnType<typeof postgres> | null = null;

export function getDatabaseUrl(overrideUrl?: string): string | null {
  const url = overrideUrl || import.meta.env.DATABASE_URL || process.env.DATABASE_URL;
  if (!url || url.includes('[PROJECT-REF]') || url.includes('ep-example-region')) {
    return null;
  }
  return url;
}

export function getSqlClient(overrideUrl?: string) {
  const url = getDatabaseUrl(overrideUrl);
  if (!url) return null;

  if (cachedClient && cachedUrl === url) {
    return cachedClient;
  }

  // Disable prepared statements for compatibility with Supabase Supavisor transaction pooler (port 6543).
  cachedUrl = url;
  cachedClient = postgres(url, {
    prepare: false,
    max: 5,
    idle_timeout: 20,
    connect_timeout: 10,
  });
  return cachedClient;
}

export function getDb(overrideUrl?: string) {
  const client = getSqlClient(overrideUrl);
  if (!client) return null;
  return drizzle(client, { schema });
}
