import Link from 'next/link';
import { and, desc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { articles } from '@/db/schema';
import { Logo } from '@/components/brand/logo';
import { ProductCard } from '@/components/catalog/product-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';
import { ArrowLeftIcon, RollIcon, SampleIcon, ShieldIcon } from '@/components/ui/icons';
import { NewsletterForm } from '@/components/marketing/newsletter-form';
import {
  getCategories,
  getFeaturedProducts,
  getLatestProducts,
  groupCategories,
  listExclusiveProducts,
} from '@/modules/catalog/service';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

/**
 * Storefront homepage (Phase C). Sections render live catalog data.
 * DEMO products are labelled; no reviews/prices/stock are fabricated —
 * the reviews section intentionally does not exist until real reviews do.
 */

const TRUST_ITEMS = [
  {
    icon: ShieldIcon,
    title: 'تأمین شفاف و قابل ردیابی',
    text: 'موجودی تأمین‌کننده هرگز به‌جای موجودی انبار نمایش داده نمی‌شود؛ وضعیت هر کالا روشن است.',
  },
  {
    icon: RollIcon,
    title: 'واحد فروش بر حسب کالا',
    text: 'متری، طاقه‌ای، عددی یا نمونه — هر محصول بر اساس نوع خودش فروخته می‌شود.',
  },
  {
    icon: SampleIcon,
    title: 'نمونه پیش از خرید عمده',
    text: 'بافت واقعی پارچه را پیش از سفارش طاقه‌ای بررسی کنید.',
  },
] as const;

const PATTERN_IMAGES = [
  '/brand/pattern/LOOMA_Pattern_Weave_Full_v1.0.svg',
  '/brand/pattern/LOOMA_Pattern_Weave_Tile_v1.0.svg',
  '/brand/pattern/LOOMA_Pattern_Weave_GoldOnCypress_v1.0.svg',
] as const;

const SUBBRANDS = [
  { en: 'LOOMA Fabric', fa: 'پارچه' },
  { en: 'LOOMA Living', fa: 'زندگی' },
  { en: 'LOOMA Atelier', fa: 'آتلیه' },
  { en: 'LOOMA Trade', fa: 'تجارت' },
] as const;

export default async function HomePage() {
  const db = await getDb();
  const [allCategories, featured, latest, latestArticles, exclusive] = await Promise.all([
    getCategories(db),
    getFeaturedProducts(db, 4),
    getLatestProducts(db, 4),
    db
      .select()
      .from(articles)
      .where(and(eq(articles.status, 'published')))
      .orderBy(desc(articles.publishedAt))
      .limit(2),
    listExclusiveProducts(db, 4),
  ]);
  const byParent = groupCategories(allCategories);
  const rootCategories = (byParent.get(null) ?? []).filter((c) => c.showInMenu);
  const categoriesWithChildren = rootCategories.slice(0, 4);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-cypress text-ivory">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/pattern/LOOMA_Pattern_Weave_GoldOnCypress_v1.0.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15"
        />
        <Container className="relative grid items-center gap-12 py-20 lg:grid-cols-2 lg:py-28">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-latin text-sm tracking-[0.2em] text-ivory/70" dir="ltr">
                {SITE.descriptor}
              </span>
            </div>
            <Heading as="h1" tone="onDark" className="mt-7">
              {SITE.taglineFa}
            </Heading>
            <Text tone="onDarkMuted" className="mt-6 max-w-xl text-lg leading-9">
              خرید خرده و عمده پارچه، محصولات تولید اختصاصی و تأمین تخصصی برای کسب‌وکارها — با قیمت پلکانی شفاف و منشأ تأمین روشن.
            </Text>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button href="/shop" variant="gold" size="lg">
                مشاهده محصولات
                <ArrowLeftIcon className="h-5 w-5" />
              </Button>
              <Button href="/wholesale" size="lg" variant="outlineLight">
                خرید عمده
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-2xl border border-ivory/15 bg-ivory/5 p-10">
            <Logo variant="stackedReversed" className="h-52 sm:h-64" />
          </div>
        </Container>
      </section>

      {/* Trust strip */}
      <section className="border-b border-hairline bg-ivory">
        <Container className="grid gap-8 py-10 sm:grid-cols-3">
          {TRUST_ITEMS.map((item) => (
            <div key={item.title} className="flex items-start gap-4">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cypress text-gold">
                <item.icon className="h-6 w-6" />
              </span>
              <span>
                <span className="block font-extrabold text-charcoal">{item.title}</span>
                <span className="mt-1 block text-sm leading-7 text-stone">{item.text}</span>
              </span>
            </div>
          ))}
        </Container>
      </section>

      {/* Featured collections (live categories) */}
      {/* LOOMA-exclusive collection (DB-flagged products only) */}
      {exclusive.length > 0 && (
        <section aria-label="کالکشن تولید اختصاصی لوما" className="border-b border-hairline bg-ivory py-16 lg:py-20">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>تولید اختصاصی LOOMA</Eyebrow>
                <Heading className="mt-3">کالکشن تولید اختصاصی لوما</Heading>
                <Text tone="muted" className="mt-3 max-w-2xl leading-8">
                  روسری و شال و پارچه‌هایی که با مشخصات فنی مشخص در مجموعه لوما تولید شده‌اند؛ با نشان «تولید اختصاصی LOOMA» روی هر کالا.
                </Text>
              </div>
              <Button href="/looma-exclusive" variant="outline">
                معرفی کالکشن
                <ArrowLeftIcon className="h-5 w-5" />
              </Button>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {exclusive.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </Container>
        </section>
      )}

      <section id="collections" className="scroll-mt-32 py-16 lg:py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>فروشگاه</Eyebrow>
              <Heading className="mt-3">کلکسیون‌های شال و روسری</Heading>
            </div>
            <Button href="/shop" variant="outline">
              همه محصولات
              <ArrowLeftIcon className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categoriesWithChildren.map((cat, i) => (
              <Link
                key={cat.id}
                href={`/shop/${cat.slug}`}
                className="group overflow-hidden rounded-xl border border-hairline bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={PATTERN_IMAGES[i % PATTERN_IMAGES.length]}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  className="h-40 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <span className="block p-6">
                  <Heading as="h3">{cat.nameFa}</Heading>
                  {(byParent.get(cat.id) ?? []).length > 0 && (
                    <span className="mt-2 block text-sm leading-7 text-stone">
                      {(byParent.get(cat.id) ?? []).map((c) => c.nameFa).join(' · ')}
                    </span>
                  )}
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-cypress">
                    مشاهده دسته
                    <ArrowLeftIcon className="h-4 w-4" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      {/* Featured products */}
      {featured.length > 0 && (
        <section className="border-y border-hairline bg-ivory py-16 lg:py-20">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>منتخب لوما</Eyebrow>
                <Heading className="mt-3">پارچه‌های ویژه</Heading>
              </div>
              {featured.some((p) => p.isDemo) && <Badge tone="demo">شامل کالای نمایشی</Badge>}
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Wholesale teaser */}
      <section id="wholesale" className="scroll-mt-32 bg-cypress py-16 text-ivory lg:py-20">
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow tone="onDark">خریداران حرفه‌ای و تولیدکنندگان</Eyebrow>
            <Heading tone="onDark" className="mt-3">
              خرید عمده پارچه
            </Heading>
            <Text tone="onDarkMuted" className="mt-5 max-w-xl leading-9">
              حساب تجاری با قیمت پلکانی طاقه‌ای، استعلام رسمی و پیش‌فاکتور —
              همه با تأیید موجودی و قیمت نهایی پیش از قطعی‌شدن سفارش.
            </Text>
            <ul className="mt-7 space-y-3">
              {['قیمت پلکانی بر اساس متراژ و طاقه', 'پیش‌فاکتور رسمی و قابل استعلام', 'تأیید موجودی و قیمت نهایی پیش از ثبت قطعی'].map((point) => (
                <li key={point} className="flex items-center gap-3 text-[15px]">
                  <span aria-hidden="true" className="h-2 w-2 shrink-0 rotate-45 bg-gold" />
                  {point}
                </li>
              ))}
            </ul>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Button variant="gold" size="lg" disabled title="فرم درخواست دسترسی عمده در فاز F فعال می‌شود">
                ثبت درخواست دسترسی عمده
              </Button>
              <span className="text-sm text-ivory/60">فعال‌سازی فرم در فاز F</span>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl border border-ivory/15">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/pattern/LOOMA_Pattern_Weave_Full_v1.0.svg"
              alt=""
              aria-hidden="true"
              className="h-72 w-full object-cover sm:h-80"
            />
          </div>
        </Container>
      </section>

      {/* Samples teaser */}
      <section id="samples" className="scroll-mt-32 py-16 lg:py-20">
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <Eyebrow>پیش از خرید</Eyebrow>
            <Heading className="mt-3">نمونه پارچه، قبل از انتخاب نهایی</Heading>
            <Text tone="muted" className="mt-5 max-w-xl leading-9">
              چند نمونه از پارچه‌های موردنظر را سفارش دهید، بافت و رنگ واقعی
              را از نزدیک ببینید و بعد با اطمینان خرید عمده کنید.
            </Text>
            <div className="mt-8">
              <Button href="/shop?sample=1">
                مشاهده کالاهای نمونه‌دار
                <ArrowLeftIcon className="h-5 w-5" />
              </Button>
            </div>
          </div>
          <div className="order-1 grid grid-cols-2 gap-4 lg:order-2">
            {PATTERN_IMAGES.slice(0, 2).map((src, i) => (
              <div key={src} className="overflow-hidden rounded-xl border border-hairline bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" aria-hidden="true" loading="lazy" className="h-44 w-full object-cover sm:h-52" />
                <p className="p-4 text-sm font-bold text-charcoal">
                  {i === 0 ? 'بافت ساده' : 'بافت برجسته'}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Latest products */}
      {latest.length > 0 && (
        <section className="border-y border-hairline bg-white py-16 lg:py-20">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>تازه‌ها</Eyebrow>
                <Heading className="mt-3">جدیدترین پارچه‌ها</Heading>
              </div>
              <Button href="/shop" variant="outline">
                همه محصولات
                <ArrowLeftIcon className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {latest.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Brand story */}
      <section id="story" className="scroll-mt-32 py-16 lg:py-20">
        <Container className="text-center">
          <Logo className="h-16" />
          <Heading className="mx-auto mt-8 max-w-2xl">یک برند مادر، چهار مسیر تخصصی</Heading>
          <Text tone="muted" className="mx-auto mt-5 max-w-2xl leading-9">
            لوما با معماری یکپارچه برند، نیاز پارچه را از مصرف‌کننده نهایی تا
            تولیدکننده و تاجر پوشش می‌دهد؛ با یک زبان بصری و استاندارد واحد.
          </Text>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            {SUBBRANDS.map((brand) => (
              <span
                key={brand.en}
                className="inline-flex items-center gap-2 rounded-full border border-hairline bg-white px-4 py-2 text-sm font-bold text-cypress"
              >
                <span className="font-latin" dir="ltr">
                  {brand.en}
                </span>
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-gold" />
                {brand.fa}
              </span>
            ))}
          </div>
        </Container>
      </section>

      {/* Education */}
      {latestArticles.length > 0 && (
        <section className="border-t border-hairline bg-ivory py-16">
          <Container>
            <Eyebrow>مجله لوما</Eyebrow>
            <Heading className="mt-3">آموزش و راهنمای خرید</Heading>
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {latestArticles.map((a) => (
                <Link
                  key={a.id}
                  href={`/blog/${a.slug}`}
                  className="rounded-xl border border-hairline bg-white p-6 transition-shadow hover:shadow-md"
                >
                  <span className="flex items-center gap-2">
                    <Heading as="h3">{a.titleFa}</Heading>
                    {a.isDemo && <Badge tone="demo">نمایشی</Badge>}
                  </span>
                  {a.excerptFa && (
                    <p className="mt-3 leading-8 text-stone">{a.excerptFa}</p>
                  )}
                </Link>
              ))}
            </div>
          </Container>
        </section>
      )}

      {/* Newsletter */}
      <section className="border-t border-hairline bg-white py-16">
        <Container className="text-center">
          <Eyebrow>خبرنامه لوما</Eyebrow>
          <Heading className="mt-3">از پارچه‌های جدید باخبر شوید</Heading>
          <Text tone="muted" className="mx-auto mt-4 max-w-xl">
            ایمیل خود را وارد کنید تا از کلکسیون‌های جدید و شرایط فروش عمده مطلع شوید.
          </Text>
          <NewsletterForm />
        </Container>
      </section>
    </>
  );
}
