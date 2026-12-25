'use server';

import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { products, carts } from '@/db/schema';
import { getSessionCustomer } from '@/lib/auth';
import type { SellingUnit } from '@/modules/catalog/types';
import {
  attachUserToCart,
  createCart,
  getCartByGuestToken,
  getCartForUser,
  mergeGuestCartIntoUserCart,
  removeCartItem,
  updateCartItemQty,
  upsertCartItem,
} from '@/modules/cart/service';

const CART_COOKIE = 'looma_cart';

const addSchema = z.object({
  productId: z.uuid(),
  slug: z.string().min(1),
  variantId: z.string().optional(),
  unit: z.enum(['meter', 'roll', 'piece', 'sample']),
  qty: z.coerce.number().int().min(1).max(100000),
});

/** Resolve (or create) the current cart: logged-in user cart wins, else guest cookie cart. */
export async function ensureCurrentCart() {
  const db = await getDb();
  const session = await getSessionCustomer(db).catch(() => null);
  if (session?.user) {
    const userCart = await getCartForUser(db, session.user.id);
    const store0 = await cookies();
    const guestToken0 = store0.get(CART_COOKIE)?.value;
    if (userCart) {
      if (guestToken0 && guestToken0 !== userCart.guestToken) {
        const guestCart0 = await getCartByGuestToken(db, guestToken0);
        if (guestCart0 && guestCart0.id !== userCart.id && !guestCart0.userId) {
          await mergeGuestCartIntoUserCart(db, guestCart0.id, userCart.id);
        }
      }
      return { db, cart: userCart };
    }
    const store = await cookies();
    const guestToken = store.get(CART_COOKIE)?.value;
    if (guestToken) {
      const guestCart = await getCartByGuestToken(db, guestToken);
      if (guestCart) {
        await attachUserToCart(db, guestCart.id, session.user.id, session.customer?.id ?? null);
        return { db, cart: guestCart };
      }
    }
    const token = randomBytes(24).toString('base64url');
    const cart = await createCart(db, token, session.user.id, session.customer?.id ?? null);
    store.set(CART_COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
    return { db, cart };
  }

  const store = await cookies();
  const existingToken = store.get(CART_COOKIE)?.value;
  if (existingToken) {
    const existing = await getCartByGuestToken(db, existingToken);
    if (existing) return { db, cart: existing };
  }
  const token = randomBytes(24).toString('base64url');
  const cart = await createCart(db, token);
  store.set(CART_COOKIE, token, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return { db, cart };
}

export async function getOptionalCartId(): Promise<string | null> {
  const db = await getDb();
  const store = await cookies();
  const session = await getSessionCustomer(db).catch(() => null);
  if (session?.user) {
    const cart = await getCartForUser(db, session.user.id);
    if (cart) return cart.id;
  }
  const token = store.get(CART_COOKIE)?.value;
  if (!token) return null;
  const cart = await getCartByGuestToken(db, token);
  return cart?.id ?? null;
}

export async function addToCartAction(formData: FormData) {
  const parsed = addSchema.safeParse({
    productId: formData.get('productId'),
    slug: formData.get('slug'),
    variantId: formData.get('variantId') || undefined,
    unit: formData.get('unit'),
    qty: formData.get('qty'),
  });
  if (!parsed.success) redirect('/');
  const { productId, slug, variantId, unit, qty } = parsed.data;

  const { db, cart } = await ensureCurrentCart();
  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product || product.status !== 'active') redirect(`/products/${slug}?error=unavailable`);
  const allowedUnits = (product.sellingUnits as SellingUnit[]) ?? [];
  if (!allowedUnits.includes(unit)) redirect(`/products/${slug}?error=invalid_unit`);
  if (qty < product.moq) redirect(`/products/${slug}?error=below_moq`);
  // Keep carts row fresh for "latest cart" resolution.
  await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));

  await upsertCartItem(db, cart.id, { productId, variantId: variantId ?? null, unit, qty });
  revalidatePath('/cart');
  redirect('/cart');
}

export async function updateQtyAction(formData: FormData) {
  const itemId = String(formData.get('itemId') ?? '');
  const qty = Number(formData.get('qty') ?? 0);
  if (!itemId || !Number.isInteger(qty) || qty < 0 || qty > 100000) return;
  // Scope to the caller's own cart (guest cookie or account) — IDOR guard.
  const { db, cart } = await ensureCurrentCart();
  await updateCartItemQty(db, cart.id, itemId, qty);
  revalidatePath('/cart');
}

export async function removeItemAction(formData: FormData) {
  const itemId = String(formData.get('itemId') ?? '');
  if (!itemId) return;
  const { db, cart } = await ensureCurrentCart();
  await removeCartItem(db, cart.id, itemId);
  revalidatePath('/cart');
}
