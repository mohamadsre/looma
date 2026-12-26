'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';

/**
 * Root error boundary (App Router). Technical details (stack traces,
 * digests beyond the opaque error id) are NEVER rendered to users —
 * they are logged to the console for operators only.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[looma] unhandled UI error:', error?.digest ?? error?.message);
  }, [error]);

  return (
    <Container className="py-20 lg:py-28">
      <div className="mx-auto max-w-md rounded-2xl border border-hairline bg-white p-8 text-center shadow-sm">
        <p className="font-mono text-sm font-bold text-gold" dir="ltr">
          LOOMA
        </p>
        <Heading as="h1" className="mt-3">
          خطایی رخ داده است
        </Heading>
        <Text tone="muted" className="mt-3 leading-8">
          در پردازش درخواست شما مشکلی پیش آمد. اگر سفارش یا پرداختی در حال انجام بود،
          ابتدا وضعیت آن را در پنل کاربری بررسی کنید؛ در صورت تداوم مشکل با پشتیبانی تماس بگیرید.
        </Text>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center rounded-lg bg-cypress px-5 text-sm font-bold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-gold"
          >
            تلاش دوباره
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-lg border border-hairline px-5 text-sm font-bold text-cypress transition hover:bg-ivory focus:outline-none focus:ring-2 focus:ring-gold"
          >
            بازگشت به خانه
          </Link>
        </div>
        <p className="mt-6 text-xs leading-6 text-stone">
          <Link href="/contact" className="font-bold text-cypress underline underline-offset-4">
            تماس با پشتیبانی لوما
          </Link>
        </p>
      </div>
    </Container>
  );
}
