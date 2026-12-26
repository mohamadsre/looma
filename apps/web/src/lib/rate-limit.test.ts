// @vitest-environment node
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Db } from '@/db/client';
import * as schema from '@/db/schema';
import { rateLimit } from './rate-limit';

const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), '../../drizzle');

let db: Db;
let client: PGlite;

beforeAll(async () => {
  client = new PGlite();
  db = drizzlePglite(client, { schema }) as unknown as Db;
  await migrate(db as never, { migrationsFolder });
}, 180_000);

afterAll(async () => {
  await client?.close();
});

describe('DB-backed rateLimit', () => {
  it('allows up to the limit and blocks beyond it', async () => {
    const key = 'test-basic';
    expect(await rateLimit(db, key, 3, 60_000)).toBe(true);
    expect(await rateLimit(db, key, 3, 60_000)).toBe(true);
    expect(await rateLimit(db, key, 3, 60_000)).toBe(true);
    expect(await rateLimit(db, key, 3, 60_000)).toBe(false);
  });

  it('keeps separate keys independent', async () => {
    expect(await rateLimit(db, 'test-key-a', 1, 60_000)).toBe(true);
    expect(await rateLimit(db, 'test-key-b', 1, 60_000)).toBe(true);
    expect(await rateLimit(db, 'test-key-a', 1, 60_000)).toBe(false);
  });

  it('resets when the window rolls over', async () => {
    const key = 'test-window';
    expect(await rateLimit(db, key, 1, 200)).toBe(true);
    expect(await rateLimit(db, key, 1, 200)).toBe(false);
    await new Promise((r) => setTimeout(r, 260));
    expect(await rateLimit(db, key, 1, 200)).toBe(true);
  });

  it('is atomic under concurrency (no overshoot)', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => rateLimit(db, 'test-concurrent', 5, 60_000)),
    );
    expect(results.filter(Boolean)).toHaveLength(5);
    expect(results.filter((r) => !r)).toHaveLength(5);
  });

  it('fails closed when the database errors', async () => {
    const broken = {
      insert: () => {
        throw new Error('connection lost');
      },
    } as unknown as Db;
    expect(await rateLimit(broken, 'test-broken', 5, 60_000)).toBe(false);
  });
});
