import type { Metadata } from 'next';
import { getDb } from '@/db/client';
import { ProductCard } from '@/components/catalog/product-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';
import { listExclusiveProducts } from '@/modules/catalog/service';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'تولید اختصاصی LOOMA | روسری و شال تولید اختصاصی',
  description:
    'کالکشن تولید اختصاصی لوما؛ روسری ژاکارد، روسری طرح‌دار و شال ژاکارد با مشخصات فنی، قیمت پلکانی خرده و عمده و امکان سفارش نمونه و تولید اختصاصی برای برندها.',
  alternates: { canonical: '/looma-exclusive' },
};

const PRINCIPLES = [
  {
    title: 'مشخصات فنی شفاف',
    text: 'ترکیب الیاف، عرض، وزن و نوع بافت هر کالا روی صفحه محصول ثبت شده است؛ فیلد ناموجود با حدس پر نمی‌شود.',
  },
  {
    title: 'کنترل کیفیت لات',
    text: 'موجودی انبار فقط از لات‌های تأییدشده کنترل کیفیت نمایش داده می‌شود و تخصیص آن هنگام سفارش رزرو می‌شود.',
  },
  {
    title: 'سفارش عمده و اختصاصی',
    text: 'فروشگاه‌ها و برندها می‌توانند استعلام عمده ثبت کنند و برای تولید اختصاصی با رنگ و طرح خودشان مذاکره کنند.',
  },
] as const;

export default async function LoomExclusivePage() {
  const db = await getDb();
  const exclusive = await listExclusiveProducts(db, 24);

  return (
    <>
      <section className="border-b border-hairline bg-ivory">
        <Container className="py-14 lg:py-20">
          <Eyebrow>LOOMA Exclusive</Eyebrow>
          <Heading as="h1" className="mt-4 max-w-3xl">
            تولید اختصاصی LOOMA
          </Heading>
          <Text tone="muted" className="mt-5 max-w-3xl text-lg leading-9">
            کالکشن تولیدی لوما با تمرکز بر روسری و شال: روسری ژاکارد، روسری طرح‌دار و شال ژاکارد با رنگ‌بندی و مشخصات فنی روشن.
            هر کالای این کالکشن روی صفحه‌اش نشان «تولید اختصاصی LOOMA» دارد — این نشان فقط برای محصولات تولید خود مجموعه است.
          </Text>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/shop/scarf-shawl" size="lg">مشاهده روسری و شال</Button>
            <Button href="/account/quotations/new" size="lg" variant="outline">استعلام تولید اختصاصی</Button>
          </div>
        </Container>
      </section>

      <Container className="py-14 lg:py-20">
        <div className="grid gap-5 md:grid-cols-3">
          {PRINCIPLES.map((item) => (
            <div key={item.title} className="rounded-xl border border-hairline bg-white p-6">
              <Heading as="h3">{item.title}</Heading>
              <Text tone="muted" className="mt-3 text-sm leading-8">{item.text}</Text>
            </div>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap items-center gap-3">
          <Heading as="h2">محصولات کالکشن</Heading>
          <Badge tone="demo">داده نمایشی محیط توسعه</Badge>
        </div>
        {exclusive.length === 0 ? (
          <Text tone="muted" className="mt-6">در حال حاضر کالایی در این کالکشن ثبت نشده است.</Text>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {exclusive.map((prod) => (
              <ProductCard key={prod.id} product={prod} />
            ))}
          </div>
        )}

        <div className="mt-16 rounded-2xl bg-cypress p-8 text-ivory lg:p-12">
          <Eyebrow tone="onDark">همکاری تولیدی</Eyebrow>
          <Heading as="h2" tone="onDark" className="mt-4">تولید اختصاصی برای برند شما</Heading>
          <Text tone="onDarkMuted" className="mt-4 max-w-3xl leading-9">
            فروشگاه‌ها و برندها می‌توانند طرح، رنگ و تیراژ موردنیاز خود را استعلام کنند؛ زمان تأمین و حداقل سفارش پس از بررسی فروش اعلام می‌شود و هیچ قیمتی پیش از تأیید قطعی نمی‌شود.
          </Text>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/account/quotations/new" size="lg" variant="gold">ثبت درخواست همکاری</Button>
            <Button href="/wholesale" size="lg" variant="outlineLight">شرایط خرید عمده</Button>
          </div>
        </div>
      </Container>
    </>
  );
}
