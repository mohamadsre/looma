import { migrate } from 'drizzle-orm/pglite/migrator';
import { migrate as migratePg } from 'drizzle-orm/node-postgres/migrator';
import { getDb } from '../src/db/client';
import { seed } from './seed';

/**
 * Applies migrations, then (re)seeds DEMO data.
 * Local: embedded PGlite under .local-db/. Production: DATABASE_URL target
 * (seed is refused in production unless LOOMA_SEED_FORCE=1).
 */
async function main() {
  const started = Date.now();
  const db = await getDb();
  const folder = './drizzle';
  if (process.env.DATABASE_URL) {
    await migratePg(db as never, { migrationsFolder: folder });
  } else {
    await migrate(db as never, { migrationsFolder: folder });
  }
  console.log(`[db] migrations applied in ${Date.now() - started}ms`);
  await seed(db);
  console.log('[db] setup complete');
  process.exit(0);
}

main().catch((err) => {
  console.error('[db] setup failed:', err);
  process.exit(1);
});
