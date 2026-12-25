'use server';

import { z } from 'zod';
import { getDb } from '@/db/client';
import { newsletterSubscriptions } from '@/db/schema';

const schema = z.object({ email: z.email() });

export type NewsletterState = { status: 'idle' | 'success' | 'error'; message: string };

/** Stores the subscription only — no email is sent in this environment. */
export async function subscribeNewsletter(
  _prev: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const parsed = schema.safeParse({ email: String(formData.get('email') ?? '').trim() });
  if (!parsed.success) {
    return { status: 'error', message: 'ایمیل معتبر وارد کنید.' };
  }
  const db = await getDb();
  await db
    .insert(newsletterSubscriptions)
    .values({ email: parsed.data.email })
    .onConflictDoNothing();
  return { status: 'success', message: 'عضویت شما ثبت شد. (محیط نمایشی — ایمیلی ارسال نمی‌شود)' };
}
