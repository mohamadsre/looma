'use client';

import { useActionState } from 'react';
import { subscribeNewsletter, type NewsletterState } from '@/app/actions/newsletter';
import { Button } from '@/components/ui/button';

const initial: NewsletterState = { status: 'idle', message: '' };

export function NewsletterForm() {
  const [state, formAction, pending] = useActionState(subscribeNewsletter, initial);
  return (
    <form action={formAction} className="mx-auto mt-7 flex max-w-md flex-col gap-3 sm:flex-row">
      <label htmlFor="newsletter-email" className="sr-only">
        ایمیل
      </label>
      <input
        id="newsletter-email"
        name="email"
        type="email"
        required
        dir="ltr"
        placeholder="you@example.com"
        className="h-12 flex-1 rounded-lg border border-hairline bg-white px-4 text-left font-latin text-charcoal placeholder:text-stone focus:border-gold focus:outline-none ltr-id"
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? 'در حال ثبت…' : 'عضویت'}
      </Button>
      {state.status !== 'idle' && (
        <p role="status" className={state.status === 'error' ? 'text-sm font-bold text-error' : 'text-sm font-bold text-success'}>
          {state.message}
        </p>
      )}
    </form>
  );
}
