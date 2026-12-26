import type { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';
import { INSTAGRAM_URL, whatsappUrl } from '@/lib/site';

export const metadata: Metadata = {
  title: 'تماس با ما',
  description: 'راه‌های ارتباط با فروش لوما: واتس‌اپ فروش، اینستاگرام و درخواست استعلام عمده.',
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  const waUrl = whatsappUrl();
  return (
    <Container className="py-12 lg:py-16">
      <Eyebrow>تماس با ما</Eyebrow>
      <Heading as="h1" className="mt-3">
        گفت‌وگو با فروش لوما
      </Heading>
      <Text className="mt-5 max-w-3xl leading-9">
        برای پرسش درباره محصولات، موجودی یا شرایط خرید عمده می‌توانید از راه‌های زیر با فروش لوما در
        ارتباط باشید. برای استعلام قیمت عمده و ثبت درخواست همکاری، صفحه خرید عمده را ببینید.
      </Text>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">واتس‌اپ فروش</Heading>
          {waUrl ? (
            <>
              <Text tone="muted" className="mt-3 text-sm leading-7">
                سریع‌ترین راه گفت‌وگو درباره سفارش و موجودی، پیام در واتس‌اپ فروش است.
              </Text>
              <div className="mt-5">
                <a href={waUrl} target="_blank" rel="noreferrer">
                  <Button>ارسال پیام در واتس‌اپ</Button>
                </a>
              </div>
            </>
          ) : (
            <Text tone="muted" className="mt-3 text-sm leading-7">
              شماره واتس‌اپ فروش در زمان راه‌اندازی فروشگاه اعلام می‌شود.
            </Text>
          )}
        </div>

        <div className="rounded-xl border border-hairline bg-white p-6">
          <Heading as="h3">اینستاگرام لوما</Heading>
          {INSTAGRAM_URL ? (
            <>
              <Text tone="muted" className="mt-3 text-sm leading-7">
                تازه‌ترین کالاها و موجودی‌ها در صفحه اینستاگرام لوما معرفی می‌شود.
              </Text>
              <div className="mt-5">
                <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
                  <Button variant="outline">صفحه اینستاگرام</Button>
                </a>
              </div>
            </>
          ) : (
            <Text tone="muted" className="mt-3 text-sm leading-7">
              صفحه اینستاگرام لوما در زمان راه‌اندازی فروشگاه فعال می‌شود.
            </Text>
          )}
        </div>
      </div>

      <div className="mt-8 rounded-xl border border-hairline bg-ivory p-6">
        <Heading as="h3">خریدار عمده هستید؟</Heading>
        <Text tone="muted" className="mt-3 max-w-3xl text-sm leading-7">
          شرایط همکاری عمده، سطوح حساب تجاری و نحوه استعلام قیمت در صفحه خرید عمده توضیح داده شده است.
          پس از ثبت‌نام و تأیید حساب تجاری، قیمت‌های عمده و پلکانی برای شما فعال می‌شود.
        </Text>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button href="/wholesale">شرایط خرید عمده</Button>
          <Button href="/account/quotations/new" variant="outline">
            ثبت درخواست استعلام
          </Button>
        </div>
      </div>
    </Container>
  );
}
