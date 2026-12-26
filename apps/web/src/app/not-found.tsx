import Link from 'next/link';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';

/** 404 page — Persian, brand-consistent, guides back into the store. */
export default function NotFoundPage() {
  return (
    <Container className="py-20 lg:py-28">
      <div className="mx-auto max-w-md rounded-2xl border border-hairline bg-white p-8 text-center shadow-sm">
        <p className="font-mono text-sm font-bold text-gold" dir="ltr">
          404
        </p>
        <Heading as="h1" className="mt-3">
          این صفحه پیدا نشد
        </Heading>
        <Text tone="muted" className="mt-3 leading-8">
          نشانی درخواستی وجود ندارد یا جابه‌جا شده است. می‌توانید از فروشگاه شروع کنید
          یا عبارت موردنظرتان را جست‌وجو کنید.
        </Text>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/shop/scarf-shawl"
            className="inline-flex h-11 items-center rounded-lg bg-cypress px-5 text-sm font-bold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-gold"
          >
            مشاهده فروشگاه شال و روسری
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-lg border border-hairline px-5 text-sm font-bold text-cypress transition hover:bg-ivory focus:outline-none focus:ring-2 focus:ring-gold"
          >
            بازگشت به خانه
          </Link>
        </div>
      </div>
    </Container>
  );
}
