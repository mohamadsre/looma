import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

/**
 * Query type used across the app. Both adapters (PGlite local, node-postgres
 * production) expose the same Drizzle query API; typing against the PGlite
 * variant keeps inference precise, the pg instance is cast at construction.
 */
export type Db = PgliteDatabase<typeof schema>;

declare global {
  var __loomaDbPromise: Promise<Db> | undefined;
}

/**
 * Database handle:
 * - DATABASE_URL set  -> real PostgreSQL (production)
 * - otherwise         -> embedded PGlite persisted under .local-db/ (dev/tests)
 * Same Drizzle schema either way. Never hardcode credentials here.
 */
export function getDb(): Promise<Db> {
  if (!globalThis.__loomaDbPromise) {
    globalThis.__loomaDbPromise = createDb();
  }
  return globalThis.__loomaDbPromise;
}

async function createDb(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    // Hosted Postgres (Neon/Supabase/RDS…) usually requires TLS: honour an
    // explicit sslmode in the connection string (verify-* ⇒ certificate
    // validation on; require ⇒ encryption without verification). The URL
    // itself (with credentials) is never logged.
    const sslmode = /[?&]sslmode=([^&]+)/.exec(url)?.[1];
    const ssl =
      sslmode && sslmode !== 'disable'
        ? { rejectUnauthorized: sslmode.startsWith('verify') }
        : undefined;
    const pool = new Pool({
      connectionString: url,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      ...(ssl ? { ssl } : {}),
    });
    return drizzlePg(pool, { schema }) as unknown as Db;
  }
  const dataDir = join(process.cwd(), '.local-db');
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  await client.waitReady;
  return drizzlePglite(client, { schema });
}
