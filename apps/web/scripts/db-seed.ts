import { getDb } from '../src/db/client';
import { seed } from './seed';

/** Re-seed DEMO data only (assumes migrations already applied). */
async function main() {
  const db = await getDb();
  await seed(db);
  process.exit(0);
}

main().catch((err) => {
  console.error('[db] seed failed:', err);
  process.exit(1);
});
