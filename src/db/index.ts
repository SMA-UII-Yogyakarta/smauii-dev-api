import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from '@smauii/db/schema';
import type { CloudflareBindings } from '../types';

// Buat DB client dari Cloudflare Workers env bindings
export function createDb(env: CloudflareBindings) {
  const client = createClient({
    url: env.TURSO_URL,
    authToken: env.TURSO_TOKEN,
  });
  return drizzle(client, { schema });
}

export type DB = ReturnType<typeof createDb>;
