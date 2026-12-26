'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { registerAction } from '@/app/auth/actions';
import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Heading, Text } from '@/components/ui/typography';

const inputClass =
  'h-12 w-full rounded-lg border border-hairline bg-white px-4 text-charcoal placeholder:text-stone/70 focus:border-gold focus:outline-none';

export default function RegisterPage() {
  const [state, formAction, pending] = useActionState(registerAction, { error: null });

  return (
    <Container className="py-14 lg:py-20">
      <div className="mx-auto max-w-md rounded-2xl border border-hairline bg-white p-8 shadow-sm">
        <Heading as="h1">ثبت‌نام مشتری</Heading>
        <Text tone="muted" className="mt-3 text-sm leading-7">
          حساب مشتری خرده‌فروشی ایجاد می‌شود. برای خرید عمده پس از ورود، درخواست دسترسی تجاری ثبت کنید.
        </Text>
        <form action={formAction} className="mt-8 space-y-5">
          <div>
            <label htmlFor="name" className="mb-2 block text-sm font-bold text-charcoal">
              نام و نام خانوادگی
            </label>
            <input id="name" name="name" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="phone" className="mb-2 block text-sm font-bold text-charcoal">
              شماره موبایل
            </label>
            <input id="phone" name="phone" type="tel" inputMode="tel" required placeholder="۰۹۱۲…" className={inputClass} />
          </div>
          <div>
            <label htmlFor="city" className="mb-2 block text-sm font-bold text-charcoal">
              شهر
            </label>
            <input id="city" name="city" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="customerType" className="mb-2 block text-sm font-bold text-charcoal">
              نوع مشتری
            </label>
            <select id="customerType" name="customerType" required defaultValue="retail" className={inputClass}>
              <option value="retail">مشتری عادی</option>
              <option value="professional">خیاط / مزون</option>
              <option value="wholesale">فروشگاه / عمده‌فروش</option>
              <option value="manufacturer">تولیدکننده</option>
              <option value="organization">سازمان / شرکت</option>
              <option value="representative">نماینده فروش</option>
            </select>
          </div>
          <div>
            <label htmlFor="password" className="mb-2 block text-sm font-bold text-charcoal">
              گذرواژه
            </label>
            <input id="password" name="password" type="password" required minLength={8} className={inputClass} />
          </div>
          <div>
            <label htmlFor="confirm" className="mb-2 block text-sm font-bold text-charcoal">
              تکرار گذرواژه
            </label>
            <input id="confirm" name="confirm" type="password" required className={inputClass} />
          </div>
          {state.error && (
            <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
              {state.error}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? 'در حال ثبت…' : 'ایجاد حساب'}
          </Button>
          <p className="text-center text-sm text-stone">
            قبلاً ثبت‌نام کرده‌اید؟{' '}
            <Link href="/login" className="font-bold text-cypress underline underline-offset-4">
              ورود
            </Link>
          </p>
        </form>
      </div>
    </Container>
  );
}
