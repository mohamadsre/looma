import { and, desc, eq } from 'drizzle-orm';
import type { Db } from '@/db/client';
import {
  cartItems,
  carts,
  productMedia,
  products,
  productVariants,
} from '@/db/schema';
import type { SellingUnit } from '@/modules/catalog/types';
import { resolvePriceDetail, type Audience } from '@/modules/pricing/service';
import { effectiveOrderStep, qtySatisfiesStep } from '@/lib/pricing-core';

/** Raised when a quantity violates the product order step (MVP Phase 5). */
export class CartValidationError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export async function createCart(db: Db, guestToken: string, userId?: string | null, customerId?: string | null) {
  const [cart] = await db
    .insert(carts)
    .values({ guestToken, userId: userId ?? null, customerId: customerId ?? null })
    .returning();
  return cart;
}

export async function getCartByGuestToken(db: Db, guestToken: string) {
  const [cart] = await db.select().from(carts).where(eq(carts.guestToken, guestToken)).limit(1);
  return cart ?? null;
}

export async function getCartForUser(db: Db, userId: string) {
  const [cart] = await db
    .select()
    .from(carts)
    .where(eq(carts.userId, userId))
    .orderBy(desc(carts.updatedAt))
    .limit(1);
  return cart ?? null;
}

export async function attachUserToCart(db: Db, cartId: string, userId: string, customerId?: string | null) {
  await db
    .update(carts)
    .set({ userId, customerId: customerId ?? null, updatedAt: new Date() })
    .where(eq(carts.id, cartId));
}

/**
 * Attach the guest cart (by cookie token) to a freshly logged-in user:
 * adopt it when the user has no cart yet, otherwise merge items into the
 * user's cart. Called from auth actions right after session creation.
 */
export async function attachGuestCartToUser(
  db: Db,
  guestToken: string | undefined,
  userId: string,
  customerId?: string | null,
) {
  if (!guestToken) return;
  const guestCart = await getCartByGuestToken(db, guestToken);
  if (!guestCart || guestCart.userId) return;
  const userCart = await getCartForUser(db, userId);
  if (!userCart) {
    await attachUserToCart(db, guestCart.id, userId, customerId ?? null);
    return;
  }
  if (guestCart.id !== userCart.id) {
    await mergeGuestCartIntoUserCart(db, guestCart.id, userCart.id);
  }
}

/** Merge a guest cart's items into the user's cart (used on login), then drop the guest cart. */
export async function mergeGuestCartIntoUserCart(db: Db, guestCartId: string, userCartId: string) {
  if (guestCartId === userCartId) return;
  const guestItems = await db.select().from(cartItems).where(eq(cartItems.cartId, guestCartId));
  for (const item of guestItems) {
    await upsertCartItem(db, userCartId, {
      productId: item.productId,
      variantId: item.variantId,
      unit: item.unit as SellingUnit,
      qty: item.qty,
    });
  }
  await db.delete(cartItems).where(eq(cartItems.cartId, guestCartId));
  await db.delete(carts).where(eq(carts.id, guestCartId));
}

export async function upsertCartItem(
  db: Db,
  cartId: string,
  args: { productId: string; variantId?: string | null; unit: SellingUnit; qty: number },
  opts?: { validateStep?: boolean },
) {
  const existing = await db
    .select()
    .from(cartItems)
    .where(
      and(
        eq(cartItems.cartId, cartId),
        eq(cartItems.productId, args.productId),
        eq(cartItems.unit, args.unit),
      ),
    );
  const match = existing.find((i) => (i.variantId ?? null) === (args.variantId ?? null));
  const resultingQty = (match?.qty ?? 0) + args.qty;
  if (opts?.validateStep) {
    const [product] = await db.select().from(products).where(eq(products.id, args.productId)).limit(1);
    const step = effectiveOrderStep(product?.orderStep, args.unit);
    if (product && !qtySatisfiesStep(resultingQty, step)) {
      throw new CartValidationError('invalid_step', 'تعداد انتخابی مضرب گام سفارش کالا نیست.');
    }
  }
  if (match) {
    await db
      .update(cartItems)
      .set({ qty: resultingQty, updatedAt: new Date() })
      .where(eq(cartItems.id, match.id));
    return match.id;
  }
  const [row] = await db.insert(cartItems).values({ cartId, ...args, variantId: args.variantId ?? null }).returning();
  return row.id;
}

/**
 * Cart-scoped mutations (security gate): an item may only be changed or
 * removed through the cart that owns it — never by bare item id.
 */
export async function updateCartItemQty(db: Db, cartId: string, itemId: string, qty: number) {
  if (qty <= 0) {
    await db.delete(cartItems).where(and(eq(cartItems.cartId, cartId), eq(cartItems.id, itemId)));
    return;
  }
  await db
    .update(cartItems)
    .set({ qty, updatedAt: new Date() })
    .where(and(eq(cartItems.cartId, cartId), eq(cartItems.id, itemId)));
}

export async function removeCartItem(db: Db, cartId: string, itemId: string) {
  await db.delete(cartItems).where(and(eq(cartItems.cartId, cartId), eq(cartItems.id, itemId)));
}

export type CartViewItem = {
  id: string;
  productId: string;
  slug: string;
  nameFa: string;
  sku: string;
  variantNameFa: string | null;
  imageUrl: string | null;
  unit: SellingUnit;
  qty: number;
  unitPriceToman: number | null;
  lineTotalToman: number | null;
  /** Applied pricing tier minimum (null = per-customer price). */
  tierMinQty: number | null;
  orderStep: number;
};

export async function getCartView(
  db: Db,
  cartId: string,
  audience: Audience = 'retail',
  customerId?: string | null,
): Promise<{ items: CartViewItem[]; subtotalToman: number; hasUnpriced: boolean }> {
  const rows = await db
    .select({
      item: cartItems,
      product: products,
      variant: productVariants,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cartId));

  const items: CartViewItem[] = [];
  let subtotal = 0;
  let hasUnpriced = false;
  for (const row of rows) {
    const [media] = await db
      .select()
      .from(productMedia)
      .where(eq(productMedia.productId, row.product.id))
      .orderBy(productMedia.sortOrder)
      .limit(1);
    const unit = row.item.unit as SellingUnit;
    const resolved = await resolvePriceDetail(db, {
      productId: row.product.id,
      audience,
      unit,
      qty: row.item.qty,
      customerId,
      wholesaleEnabled: row.product.wholesaleEnabled,
    });
    const unitPrice = resolved?.unitPriceToman ?? null;
    const lineTotal = unitPrice != null ? unitPrice * row.item.qty : null;
    if (lineTotal == null) hasUnpriced = true;
    else subtotal += lineTotal;
    items.push({
      id: row.item.id,
      productId: row.product.id,
      slug: row.product.slug,
      nameFa: row.product.nameFa,
      sku: row.product.sku,
      variantNameFa: row.variant?.nameFa ?? null,
      imageUrl: media?.url ?? null,
      unit,
      qty: row.item.qty,
      unitPriceToman: unitPrice,
      lineTotalToman: lineTotal,
      tierMinQty: resolved?.tierMinQty ?? null,
      orderStep: row.product.orderStep,
    });
  }
  return { items, subtotalToman: subtotal, hasUnpriced };
}

export async function countCartItems(db: Db, cartId: string): Promise<number> {
  const rows = await db.select({ qty: cartItems.qty }).from(cartItems).where(eq(cartItems.cartId, cartId));
  return rows.reduce((sum, r) => sum + r.qty, 0);
}
