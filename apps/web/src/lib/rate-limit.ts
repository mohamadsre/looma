import { lt, sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { rateLimits } from '@/db/schema';

/**
 * DB-backed fixed-window rate limiter (PostgreSQL).
 *
 * Why DB-backed: the previous in-memory limiter only worked within a single
 * process — it reset on restart and was ineffective behind multiple server
 * instances. Storing counters in Postgres (the same database the app already
 * uses) makes the limit global across instances with ZERO new infrastructure
 * cost (no Redis/paid service). The bucket key embeds the window bucket
 * (`<action>:<id>:<bucket>`), and the increment is a single atomic
 * INSERT … ON CONFLICT DO UPDATE, so concurrent requests cannot race past
 * the limit.
 *
 * Failure mode: if the limiter query itself fails we DENY the request
 * (fail-closed) and log — auth/checkout flows need the DB anyway, so a
 * broken limiter coincides with a broken app rather than a silent bypass.
 *
 * Expired buckets are pruned opportunistically (probabilistic cleanup on
 * ~2% of calls) to bound table growth without needing a cron job.
 */
export async function rateLimit(
  db: Db,
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  try {
    const bucket = Math.floor(Date.now() / windowMs);
    const bucketKey = `${key}:${bucket}`;
    const windowStart = new Date(bucket * windowMs);

    const rows = await db
      .insert(rateLimits)
      .values({ bucketKey, windowStart, count: 1 })
      .onConflictDoUpdate({
        target: rateLimits.bucketKey,
        set: {
          count: sql`${rateLimits.count} + 1`,
          updatedAt: new Date(),
        },
      })
      .returning({ count: rateLimits.count });

    const count = rows[0]?.count ?? 1;

    if (Math.random() < 0.02) {
      await db
        .delete(rateLimits)
        .where(lt(rateLimits.windowStart, new Date(windowStart.getTime() - windowMs * 2)))
        .catch(() => undefined);
    }

    return count <= limit;
  } catch (err) {
    console.error('[rate-limit] failed; denying request:', err);
    return false;
  }
}
