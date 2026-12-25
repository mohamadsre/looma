import type { Metadata } from 'next';
import Link from 'next/link';
import { desc, eq } from 'drizzle-orm';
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

export default async function BlogPage() {
  const db = await getDb();
  const rows = await db
    .select()
    .from(articles)
    .where(eq(articles.status, 'published'))
    .orderBy(desc(articles.publishedAt));

  return (
    <Container className="py-10 lg:py-14">
      <Heading as="h1">مجله لوما</Heading>
      <Text tone="muted" className="mt-3 max-w-2xl">
        آموزش انتخاب پارچه، مراقبت از منسوجات و راهنمای خرید عمده.
      </Text>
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
