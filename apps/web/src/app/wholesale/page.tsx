import type { Metadata } from 'next';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Eyebrow, Heading, Text } from '@/components/ui/typography';

export const metadata: Metadata = {
  title: 'خرید عمده پارچه و روسری | همکاری با فروشگاه‌ها و تولیدکنندگان',
  description:
    'شرایط خرید عمده لوما: قیمت پلکانی شفاف، حداقل سفارش هر کالا، استعلام پیش‌فاکتور و تأمین تخصصی برای فروشگاه‌ها، مزون‌ها و تولیدکنندگان.',
  alternates: { canonical: '/wholesale' },
};

const STEPS = [
  {
    title: '۱. ثبت‌نام و تکمیل پروفایل کسب‌وکار',
    text: 'با شماره موبایل ثبت‌نام کنید، نوع مشتری (عمده، تولیدکننده یا سازمان) را انتخاب و پروفایل کسب‌وکار را در پنل تکمیل کنید.',
  },
  {
    title: '۲. بررسی و فعال‌سازی قیمت عمده',
    text: 'درخواست شما توسط فروش بررسی می‌شود (در انتظار بررسی / تأیید / نیازمند اطلاعات تکمیلی / رد). پس از تأیید، قیمت عمده و پلکان‌های حجمی برای حسابتان فعال می‌شود.',
  },
  {
    title: '۳. سفارش یا استعلام',
    text: 'می‌توانید مستقیم با قیمت عمده سبد ببندید یا برای سفارش‌های بزرگ و اختصاصی از دکمه «استعلام سفارش عمده» در صفحه کالا پیش‌فاکتور بگیرید.',
  },
  {
    title: '۴. تأیید موجودی و ارسال',
    text: 'موجودی انبار همان لحظه رزرو می‌شود؛ اقلام تأمین‌کننده‌ای پس از تأیید موجودی و قیمت نهایی توسط فروش نهایی می‌گردند.',
  },
] as const;

const RULES = [
  'قیمت هر پلکان و حداقل تعداد آن روی صفحه هر کالا شفاف است؛ هزینه پنهان وجود ندارد.',
  'قیمت نهایی همیشه روی سرور و بر اساس نوع حساب و تعداد محاسبه می‌شود.',
  'برای خیاطان و مزون‌ها پس از تکمیل پروفایل کسب‌وکار، پلکان حرفه‌ای فعال است.',
  'نمونه پارچه را پیش از سفارش طاقه‌ای یا تولید اختصاصی سفارش دهید.',
  'تولید اختصاصی روسری و شال لوما برای برندها با حداقل سفارش و زمان تأمین توافقی انجام می‌شود.',
] as const;

export default function WholesalePage() {
  return (
    <>
      <section className="border-b border-hairline bg-ivory">
        <Container className="py-14 lg:py-20">
          <Eyebrow>همکاری تجاری</Eyebrow>
          <Heading as="h1" className="mt-4 max-w-3xl">
            خرید عمده پارچه، روسری و شال
          </Heading>
          <Text tone="muted" className="mt-5 max-w-3xl text-lg leading-9">
            یک کاتالوگ، یک سبد و یک حساب برای خرده و عمده: قیمت پلکانی هر کالا شفاف است و با افزایش تعداد، خودکار وارد پلکان بعدی می‌شوید.
          </Text>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/register" size="lg">ثبت‌نام و درخواست عمده</Button>
            <Button href="/shop" size="lg" variant="outline">مشاهده کاتالوگ</Button>
            <Button href="/blog?audience=b2b" size="lg" variant="outline">مجله تجاری لوما</Button>
          </div>
        </Container>
      </section>

      <Container className="py-14 lg:py-20">
        <Heading as="h2">مراحل فعال‌سازی و خرید عمده</Heading>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {STEPS.map((s) => (
            <div key={s.title} className="rounded-xl border border-hairline bg-white p-6">
              <Heading as="h3">{s.title}</Heading>
              <Text tone="muted" className="mt-3 text-sm leading-8">{s.text}</Text>
            </div>
          ))}
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-2">
          <div className="rounded-xl border border-hairline bg-white p-6">
            <Heading as="h3">قوانین قیمت‌گذاری عمده</Heading>
            <ul className="mt-4 space-y-3">
              {RULES.map((r) => (
                <li key={r} className="flex gap-2 leading-8 text-charcoal">
                  <span aria-hidden="true" className="mt-3.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl bg-cypress p-6 text-ivory">
            <Heading as="h3" tone="onDark">تولید اختصاصی برای برندها</Heading>
            <Text tone="onDarkMuted" className="mt-3 text-sm leading-8">
              روسری ژاکارد و شال با طرح و رنگ اختصاصی فروشگاه شما؛ حداقل سفارش و زمان تأمین پس از بررسی استعلام اعلام می‌شود.
            </Text>
            <div className="mt-6">
              <Button href="/looma-exclusive" size="lg" variant="gold">معرفی کالکشن اختصاصی</Button>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}
