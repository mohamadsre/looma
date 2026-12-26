import type { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';

export const metadata: Metadata = {
  title: 'درباره لوما',
  description: 'لوما — فروشگاه تخصصی شال و روسری با مشخصات فنی شفاف، قیمت خرده و عمده روشن و موجودی تأییدشده.',
  alternates: { canonical: '/about' },
};

const VALUES = [
  {
    title: 'مشخصات شفاف',
    text: 'ترکیب الیاف، قواره، طرح، رنگ و مراقبت هر کالا دقیقاً همان است که هنگام تحویل دریافت می‌کنید؛ داده نامشخص، ثبت‌نشده می‌ماند.',
  },
  {
    title: 'قیمت روشن',
    text: 'قیمت خرده و جدول قیمت عمده هر محصول در صفحه خودش نمایش داده می‌شود و مبلغ نهایی همیشه روی سرور محاسبه می‌گردد.',
  },
  {
    title: 'موجودی مشخص',
    text: 'وضعیت هر کالا روشن است: موجود در انبار لوما پس از کنترل کیفیت، یا قابل تأمین از تأمین‌کننده تأییدشده.',
  },
] as const;

export default function AboutPage() {
  return (
    <Container className="py-12 lg:py-16">
      <Eyebrow>درباره لوما</Eyebrow>
      <Heading as="h1" className="mt-3 max-w-2xl">
        فروش شفاف شال و روسری؛ خرده و عمده
      </Heading>
      <Text className="mt-5 max-w-3xl leading-9">
        لوما فروشگاه تخصصی شال و روسری است که با یک اصل ساده کار می‌کند: هر کالا دقیقاً با همان مشخصاتی
        معرفی می‌شود که تحویل داده می‌شود. در لوما می‌توانید شال، روسری و پارچه خام روسری را هم به‌صورت
        تکی (خرده) و هم با قیمت‌های پلکانی عمده خریداری کنید؛ حداقل سفارش و گام افزایش تعداد هر کالا هم
        شفاف در صفحه محصول درج شده است.
      </Text>
      <Text className="mt-4 max-w-3xl leading-9">
        بخشی از کالاهای لوما تولید اختصاصی خودمان است و با بج «تولید اختصاصی LOOMA» مشخص می‌شود؛ بقیه
        کالاها از تولیدکننده مستقیم یا نماینده رسمی تأمین شده‌اند و منشأ تأمین هر کالا در صفحه‌اش نوشته شده
        است. برای خرید عمده و همکاری تجاری، صفحه خرید عمده شرایط همکاری را توضیح می‌دهد.
      </Text>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {VALUES.map((v) => (
          <div key={v.title} className="rounded-xl border border-hairline bg-white p-6">
            <Heading as="h3">{v.title}</Heading>
            <Text tone="muted" className="mt-3 text-sm leading-7">
              {v.text}
            </Text>
          </div>
        ))}
      </div>

      <div className="mt-10 flex flex-wrap gap-3">
        <Button href="/shop/scarf-shawl">مشاهده فروشگاه شال و روسری</Button>
        <Button href="/wholesale" variant="outline">
          شرایط خرید عمده
        </Button>
      </div>
    </Container>
  );
}
