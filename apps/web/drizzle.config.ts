import { defineConfig } from 'drizzle-kit';

/**
 * Migration generation only — no connection needed here.
 * Apply with: npm run db:setup (local PGlite) or db:migrate against
 * DATABASE_URL (production PostgreSQL).
 */
export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgresql://unused@localhost:5432/looma',
  },
});
