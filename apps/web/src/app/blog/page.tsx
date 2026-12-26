import type { Metadata } from 'next';
import Link from 'next/link';
import { and, desc, eq, or } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { articles } from '@/db/schema';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'مجله لوما',
  description: 'آموزش‌ها و راهنماهای انتخاب و خرید پارچه از مجله لوما.',
};

const AUDIENCE_FILTERS = [
  { value: 'all', label: 'همه مطالب' },
  { value: 'b2c', label: 'مصرف‌کننده' },
  { value: 'b2b', label: 'کسب‌وکار و عمده' },
] as const;

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ audience?: string }> }) {
  const db = await getDb();
  const rawAudience = (await searchParams).audience;
  const segment = rawAudience === 'b2b' || rawAudience === 'b2c' ? rawAudience : null;
  const rows = await db
    .select()
    .from(articles)
    .where(
      and(
        eq(articles.status, 'published'),
        segment ? or(eq(articles.audience, 'all'), eq(articles.audience, segment)) : undefined,
      ),
    )
    .orderBy(desc(articles.publishedAt));

  return (
    <Container className="py-10 lg:py-14">
      <Heading as="h1">مجله لوما</Heading>
      <Text tone="muted" className="mt-3 max-w-2xl">
        آموزش انتخاب پارچه، مراقبت از منسوجات و راهنمای خرید عمده.
      </Text>
      <nav className="mt-6 flex flex-wrap gap-2" aria-label="فیلتر مخاطب مطالب">
        {AUDIENCE_FILTERS.map((f) => {
          const active = (segment ?? 'all') === f.value;
          return (
            <Link
              key={f.value}
              href={f.value === 'all' ? '/blog' : `/blog?audience=${f.value}`}
              aria-current={active ? 'true' : undefined}
              className={
                'rounded-full border px-4 py-2 text-sm font-bold transition-colors ' +
                (active
                  ? 'border-cypress bg-cypress text-ivory'
                  : 'border-hairline bg-white text-charcoal hover:border-gold')
              }
            >
              {f.label}
            </Link>
          );
        })}
      </nav>
      {rows.length === 0 ? (
        <p className="mt-10 rounded-xl border border-dashed border-hairline bg-white p-8 text-center text-stone">
          هنوز مطلبی منتشر نشده است.
        </p>
      ) : (
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {rows.map((a) => (
            <Link key={a.id} href={`/blog/${a.slug}`} className="rounded-xl border border-hairline bg-white p-6 transition-shadow hover:shadow-md">
              <span className="flex items-center gap-2">
                <Heading as="h3">{a.titleFa}</Heading>
                {a.audience === 'b2b' && <Badge tone="neutral">کسب‌وکار و عمده</Badge>}
                {a.audience === 'b2c' && <Badge tone="neutral">مصرف‌کننده</Badge>}
                {a.isDemo && <Badge tone="demo">نمایشی</Badge>}
              </span>
              {a.excerptFa && <p className="mt-3 leading-8 text-stone">{a.excerptFa}</p>}
            </Link>
          ))}
        </div>
      )}
    </Container>
  );
}
