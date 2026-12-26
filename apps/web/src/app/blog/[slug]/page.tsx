import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { articles } from '@/db/schema';
import { Badge } from '@/components/ui/badge';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/typography';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const db = await getDb();
  const [row] = await db.select().from(articles).where(eq(articles.slug, slug)).limit(1);
  if (!row) return { title: 'مطلب یافت نشد' };
  return {
    title: `${row.titleFa} | مجله لوما`,
    description: row.excerptFa ?? undefined,
    alternates: { canonical: `/blog/${row.slug}` },
  };
}

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  const db = await getDb();
  const [row] = await db.select().from(articles).where(eq(articles.slug, slug)).limit(1);
  if (!row || row.status !== 'published') notFound();

  return (
    <Container className="py-10 lg:py-14">
      <nav aria-label="مسیر صفحه" className="mb-6 text-sm text-stone">
        <Link href="/blog" className="hover:text-cypress">
          مجله لوما
        </Link>
      </nav>
      <article className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center gap-2">
          <Heading as="h1">{row.titleFa}</Heading>
          {row.audience === 'b2b' && <Badge tone="neutral">کسب‌وکار و عمده</Badge>}
          {row.audience === 'b2c' && <Badge tone="neutral">مصرف‌کننده</Badge>}
          {row.isDemo && <Badge tone="demo">نمایشی</Badge>}
        </div>
        {row.excerptFa && <p className="mt-4 text-lg leading-9 text-stone">{row.excerptFa}</p>}
        <div className="mt-8 whitespace-pre-line text-base leading-9 text-charcoal">{row.bodyFa}</div>
      </article>
    </Container>
  );
}
