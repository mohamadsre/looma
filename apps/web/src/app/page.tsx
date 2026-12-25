import { Logo } from '@/components/brand/logo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';
import {
  ArrowLeftIcon,
  RollIcon,
  SampleIcon,
  ShieldIcon,
} from '@/components/ui/icons';
import { DEMO_BADGE_LABEL, SITE } from '@/lib/site';

/**
 * Phase B foundation preview.
 * This page proves the design-system integration (tokens, typography, RTL
 * shell, primitives). It intentionally contains NO product data: category
 * teasers are graphical only and everything is labelled as demonstration
 * content until the real catalog lands in Phase C.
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
    text: 'متری، طاقه‌ای، قطعه یا نمونه — هر محصول بر اساس نوع خودش فروخته می‌شود.',
  },
  {
    icon: SampleIcon,
    title: 'نمونه پیش از خرید عمده',
    text: 'بافت واقعی پارچه را پیش از سفارش طاقه‌ای بررسی کنید.',
  },
] as const;

const COLLECTION_TEASERS = [
  {
    title: 'پارچه مبلی',
    text: 'دسته‌بندی نمایشی برای فاز C',
    image: '/brand/pattern/LOOMA_Pattern_Weave_Full_v1.0.svg',
  },
  {
    title: 'پارچه پوشاک',
    text: 'دسته‌بندی نمایشی برای فاز C',
    image: '/brand/pattern/LOOMA_Pattern_Weave_Tile_v1.0.svg',
  },
  {
    title: 'پرده و دکوراسیون',
    text: 'دسته‌بندی نمایشی برای فاز C',
    image: '/brand/pattern/LOOMA_Pattern_Weave_GoldOnCypress_v1.0.svg',
  },
] as const;

const WHOLESALE_POINTS = [
  'قیمت پلکانی بر اساس متراژ و طاقه',
  'پیش‌فاکتور رسمی و قابل استعلام',
  'تأیید موجودی و قیمت نهایی پیش از ثبت قطعی',
] as const;

const SUBBRANDS = [
  { en: 'LOOMA Fabric', fa: 'پارچه' },
  { en: 'LOOMA Living', fa: 'زندگی' },
  { en: 'LOOMA Atelier', fa: 'آتلیه' },
  { en: 'LOOMA Trade', fa: 'تجارت' },
] as const;

const COLOR_SWATCHES = [
  { nameFa: 'سبز سایپرس', nameEn: 'Cypress Green', hex: '#143632', swatch: 'bg-cypress' },
  { nameFa: 'عاج گرم', nameEn: 'Warm Ivory', hex: '#F4EFE6', swatch: 'border border-hairline bg-ivory' },
  { nameFa: 'طلایی مات', nameEn: 'Matte Gold', hex: '#C49B4B', swatch: 'bg-gold' },
  { nameFa: 'زغال عمیق', nameEn: 'Deep Charcoal', hex: '#1A1D1C', swatch: 'bg-charcoal' },
  { nameFa: 'خاکستری سنگی', nameEn: 'Stone Gray', hex: '#626563', swatch: 'bg-stone' },
  { nameFa: 'خط مویی', nameEn: 'Hairline', hex: '#DDD6C8', swatch: 'bg-hairline' },
] as const;

export default function HomePage() {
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
              <Badge tone="demo">نسخه نمایشی — فاز B</Badge>
              <span className="font-latin text-sm tracking-[0.2em] text-ivory/70" dir="ltr">
                {SITE.descriptor}
              </span>
            </div>
            <Heading as="h1" tone="onDark" className="mt-7">
              {SITE.taglineFa}
            </Heading>
            <Text tone="onDarkMuted" className="mt-6 max-w-xl text-lg leading-9">
              لوما، تأمین استاندارد پارچه برای بازار ایران — فروش خرده و عمده
              با مشخصات فنی شفاف، وضعیت موجودی روشن و امکان سفارش نمونه.
            </Text>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Button href="#collections" variant="gold" size="lg">
                مشاهده کلکسیون‌ها
                <ArrowLeftIcon className="h-5 w-5" />
              </Button>
              <Button
                href="#wholesale"
                size="lg"
                variant="outline"
                className="border-ivory/40 bg-transparent text-ivory hover:border-ivory hover:bg-ivory/10"
              >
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

      {/* Collections teaser (graphical only — no product data yet) */}
      <section id="collections" className="scroll-mt-32 py-16 lg:py-20">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>فروشگاه</Eyebrow>
              <Heading className="mt-3">کلکسیون‌های پارچه</Heading>
            </div>
            <Badge tone="demo">{DEMO_BADGE_LABEL} — کاتالوگ واقعی در فاز C</Badge>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {COLLECTION_TEASERS.map((teaser) => (
              <article
                key={teaser.title}
                className="overflow-hidden rounded-xl border border-hairline bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={teaser.image}
                  alt=""
                  aria-hidden="true"
                  className="h-40 w-full object-cover"
                />
                <div className="p-6">
                  <Heading as="h3">{teaser.title}</Heading>
                  <Text tone="muted" className="mt-2 text-sm leading-7">
                    {teaser.text}
                  </Text>
                  <span
                    aria-disabled="true"
                    title="دسته‌بندی واقعی در فاز C فعال می‌شود"
                    className="mt-5 inline-flex h-9 cursor-not-allowed items-center rounded-lg border border-hairline px-4 text-sm font-bold text-stone opacity-70"
                  >
                    مشاهده دسته — به‌زودی
                  </span>
                </div>
              </article>
            ))}
          </div>

          <Text tone="muted" className="mt-6 text-sm">
            تصاویر بالا الگوی گرافیکی برند (تار و پود) هستند و عکس محصول
            محسوب نمی‌شوند. هیچ داده محصول، موجودی یا قیمتی در این نسخه
            نمایش داده نشده است.
          </Text>
        </Container>
      </section>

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
              {WHOLESALE_POINTS.map((point) => (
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
              را از نزدیک ببینید و بعد با اطمینان خرید عمده کنید. سبد نمونه
              و ارسال آن در فاز E فعال می‌شود.
            </Text>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button href="#collections">
                انتخاب نمونه از کلکسیون
                <ArrowLeftIcon className="h-5 w-5" />
              </Button>
              <Badge tone="demo">نمایشی — در فاز E</Badge>
            </div>
          </div>
          <div className="order-1 grid grid-cols-2 gap-4 lg:order-2">
            {COLLECTION_TEASERS.slice(0, 2).map((teaser) => (
              <div
                key={teaser.title}
                className="overflow-hidden rounded-xl border border-hairline bg-white"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={teaser.image}
                  alt=""
                  aria-hidden="true"
                  className="h-44 w-full object-cover sm:h-52"
                />
                <p className="p-4 text-sm font-bold text-charcoal">{teaser.title}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Brand story */}
      <section id="story" className="scroll-mt-32 border-y border-hairline bg-white py-16 lg:py-20">
        <Container className="text-center">
          <Logo className="h-16" />
          <Heading className="mx-auto mt-8 max-w-2xl">
            یک برند مادر، چهار مسیر تخصصی
          </Heading>
          <Text tone="muted" className="mx-auto mt-5 max-w-2xl leading-9">
            لوما با معماری یکپارچه برند، نیاز پارچه را از مصرف‌کننده نهایی تا
            تولیدکننده و تاجر پوشش می‌دهد؛ با یک زبان بصری و استاندارد واحد.
          </Text>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            {SUBBRANDS.map((brand) => (
              <span
                key={brand.en}
                className="inline-flex items-center gap-2 rounded-full border border-hairline bg-ivory px-4 py-2 text-sm font-bold text-cypress"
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

      {/* Design system proof */}
      <section className="py-16 lg:py-20">
        <Container>
          <Eyebrow>فاز B — سیستم طراحی</Eyebrow>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <Heading>توکن‌ها، تایپوگرافی و اجزای پایه</Heading>
            <Badge tone="demo">مطابق راهنمای برند v1.0</Badge>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COLOR_SWATCHES.map((swatch) => (
              <div
                key={swatch.hex}
                className="overflow-hidden rounded-xl border border-hairline bg-white"
              >
                <div className={`h-16 ${swatch.swatch}`} />
                <div className="flex items-center justify-between gap-3 p-4">
                  <span>
                    <span className="block font-extrabold text-charcoal">{swatch.nameFa}</span>
                    <span className="block font-latin text-sm text-stone" dir="ltr">
                      {swatch.nameEn}
                    </span>
                  </span>
                  <span className="font-mono ltr-id text-sm text-stone">{swatch.hex}</span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 rounded-xl border border-hairline bg-white p-6 sm:p-8 lg:grid-cols-3">
            <div>
              <p className="text-sm font-bold text-stone">فارسی — وزیرمتن</p>
              <p className="mt-3 text-3xl font-black text-cypress">لوما</p>
              <p className="mt-2 leading-8 text-charcoal">
                پیش از دوخت، دقیق انتخاب کن؛ نمونه‌ای از متن بدنه فارسی.
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-stone">لاتین — Plus Jakarta Sans</p>
              <p className="mt-3 font-latin text-2xl font-extrabold tracking-wide text-cypress" dir="ltr">
                LOOMA TEXTILES
              </p>
              <p className="mt-2 font-latin leading-7 text-charcoal" dir="ltr">
                Standardized Textile Supply
              </p>
            </div>
            <div>
              <p className="text-sm font-bold text-stone">فنی — IBM Plex Mono</p>
              <p className="mt-3 font-mono text-xl text-charcoal">
                SKU&nbsp;<span className="ltr-id">LM-FB-2418</span>
              </p>
              <p className="mt-2 leading-8 text-charcoal">
                شناسه‌های لاتین و فنی همیشه چپ‌به‌راست و جداشده نمایش داده می‌شوند.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-white p-6 sm:p-8">
            <Button variant="primary">دکمه اصلی</Button>
            <Button variant="gold">دکمه طلایی</Button>
            <Button variant="outline">دکمه خطی</Button>
            <Button variant="ghost">دکمه شفاف</Button>
            <span aria-hidden="true" className="mx-2 hidden h-8 w-px bg-hairline sm:block" />
            <Button size="sm" variant="outline">کوچک</Button>
            <Button size="lg" variant="outline">بزرگ</Button>
          </div>
        </Container>
      </section>
    </>
  );
}
