'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { users } from '@/db/schema';
import { createSession, destroySession, safeNextPath } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';
import { rateLimit } from '@/lib/rate-limit';
import { attachGuestCartToUser } from '@/modules/cart/service';
import { createCustomerProfile } from '@/modules/customers/service';

const CART_COOKIE = 'looma_cart';

/** Carry the guest cart into the account right after login/register. */
async function attachCurrentGuestCart(userId: string, customerId?: string | null) {
  try {
    const db = await getDb();
    const store = await cookies();
    await attachGuestCartToUser(db, store.get(CART_COOKIE)?.value, userId, customerId);
  } catch {
    // Non-fatal: cart also attaches lazily via ensureCurrentCart.
  }
}

export type AuthState = { error: string | null };

const phoneSchema = z.string().trim().regex(/^09\d{9}$/, 'شماره موبایل معتبر نیست (۰۹…)');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'نام را کامل وارد کنید'),
    phone: phoneSchema,
    password: z.string().min(8, 'گذرواژه حداقل ۸ کاراکتر باشد'),
    confirm: z.string(),
    city: z.string().trim().min(2, 'شهر را وارد کنید'),
    customerType: z.enum(['retail', 'professional', 'wholesale', 'manufacturer', 'organization', 'representative']),
  })
  .refine((d) => d.password === d.confirm, { message: 'تکرار گذرواژه مطابقت ندارد', path: ['confirm'] });

const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'گذرواژه را وارد کنید'),
});

async function clientKey(): Promise<string> {
  const h = await headers();
  return (h.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
}

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const next = safeNextPath(String(formData.get('next') ?? ''));
  if (!(await rateLimit(await getDb(), `register:${await clientKey()}`, 5, 10 * 60 * 1000))) {
    return { error: 'تلاش‌های ثبت‌نام بیش از حد است؛ کمی بعد تلاش کنید.' };
  }
  const parsed = registerSchema.safeParse({
    name: formData.get('name'),
    phone: formData.get('phone'),
    password: formData.get('password'),
    confirm: formData.get('confirm'),
    city: formData.get('city'),
    customerType: formData.get('customerType'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'داده نامعتبر است.' };
  }
  const db = await getDb();
  const [existing] = await db.select().from(users).where(eq(users.phone, parsed.data.phone)).limit(1);
  if (existing) return { error: 'این شماره موبایل قبلاً ثبت شده است. وارد شوید.' };

  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(users)
    .values({ phone: parsed.data.phone, name: parsed.data.name, passwordHash, role: 'customer' })
    .returning();
  const customer = await createCustomerProfile(db, user.id, {
    type: parsed.data.customerType,
    city: parsed.data.city,
  });
  await createSession(db, user.id);
  await attachCurrentGuestCart(user.id, customer.id);
  redirect(next);
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const next = safeNextPath(String(formData.get('next') ?? ''));
  const parsed = loginSchema.safeParse({
    phone: formData.get('phone'),
    password: formData.get('password'),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'داده نامعتبر است.' };
  }
  const key = `login:${await clientKey()}:${parsed.data.phone}`;
  if (!(await rateLimit(await getDb(), key, 6, 10 * 60 * 1000))) {
    return { error: 'تلاش‌های ورود بیش از حد است؛ کمی بعد تلاش کنید.' };
  }
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.phone, parsed.data.phone)).limit(1);
  const ok = user ? await verifyPassword(parsed.data.password, user.passwordHash) : false;
  if (!user || !ok) return { error: 'شماره موبایل یا گذرواژه نادرست است.' };
  if (user.status !== 'active') return { error: 'این حساب غیرفعال شده است.' };
  await createSession(db, user.id);
  await attachCurrentGuestCart(user.id);
  redirect(next);
}

export async function logoutAction() {
  const db = await getDb();
  await destroySession(db);
  redirect('/');
}
