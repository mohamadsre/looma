'use client';

import { Suspense, useActionState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { loginAction } from '@/app/auth/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';

const inputClass =
  'h-12 w-full rounded-lg border border-hairline bg-white px-4 text-charcoal placeholder:text-stone/70 focus:border-gold focus:outline-none';

function LoginForm() {
  const search = useSearchParams();
  const next = search.get('next') ?? '/account';
  const [state, formAction, pending] = useActionState(loginAction, { error: null });

  return (
    <form action={formAction} className="mt-8 space-y-5">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="phone" className="mb-2 block text-sm font-bold text-charcoal">
          شماره موبایل
        </label>
        <input id="phone" name="phone" type="tel" inputMode="tel" required placeholder="۰۹۱۲…" className={inputClass} />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-bold text-charcoal">
          گذرواژه
        </label>
        <input id="password" name="password" type="password" required className={inputClass} />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? 'در حال بررسی…' : 'ورود'}
      </Button>
      <p className="text-center text-sm text-stone">
        حساب ندارید؟{' '}
        <Link href="/register" className="font-bold text-cypress underline underline-offset-4">
          ثبت‌نام
        </Link>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Container className="py-14 lg:py-20">
      <div className="mx-auto max-w-md rounded-2xl border border-hairline bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2">
          <Heading as="h1">ورود</Heading>
          <Badge tone="demo">SMS در انتظار پیکربندی</Badge>
        </div>
        <Text tone="muted" className="mt-3 text-sm leading-7">
          ورود با شماره موبایل و گذرواژه انجام می‌شود. ورود با پیامک پس از عقد قرارداد با ارائه‌دهنده پیامک فعال خواهد شد — هیچ پیامکی جعلی ارسال نمی‌شود.
        </Text>
        <Suspense>
          <LoginForm />
        </Suspense>
        {process.env.NODE_ENV === 'development' && (
          <div className="mt-8 rounded-lg bg-ivory p-4 text-sm leading-7 text-stone">
            <p className="font-bold text-charcoal">حساب‌های دمو (فقط محیط توسعه)</p>
            <p>مشتری: <span className="font-mono ltr-id">09120000003</span> / <span className="font-mono ltr-id">demo1234</span></p>
            <p>عمده (در انتظار تأیید): <span className="font-mono ltr-id">09120000004</span> / <span className="font-mono ltr-id">demo1234</span></p>
          </div>
        )}
      </div>
    </Container>
  );
}
