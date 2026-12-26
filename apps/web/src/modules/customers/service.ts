import { and, desc, eq } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { addresses, auditLogs, customers, productMedia, products, wishlistItems } from '@/db/schema';
import type { Audience } from '@/modules/pricing/service';
import { ACCOUNT_LEVEL_LABELS_FA, B2B_TYPES, type AccountLevel, type CustomerType } from './types';

export type CustomerRow = typeof customers.$inferSelect;

/**
 * Pricing audience for a customer (server-side, the only mapping):
 * - approved B2B (wholesale/manufacturer/organization) → wholesale
 * - professional with a completed business profile → professional
 * - everyone else → retail
 */
export function audienceForCustomer(customer: CustomerRow | null | undefined): Audience {
  if (!customer) return 'retail';
  if (
    B2B_TYPES.includes(customer.type as (typeof B2B_TYPES)[number]) &&
    customer.wholesaleStatus === 'approved'
  ) {
    return 'wholesale';
  }
  if (customer.type === 'professional' && customer.businessName?.trim()) {
    return 'professional';
  }
  return 'retail';
}

/** Background account level for display + terms (never changes the UI). */
export function accountLevelForCustomer(
  customer: CustomerRow | null | undefined,
): { level: AccountLevel; labelFa: string } {
  if (!customer) return { level: 1, labelFa: 'مشتری عادی' };
  if (customer.type === 'representative' && customer.wholesaleStatus === 'approved') {
    return { level: 3, labelFa: ACCOUNT_LEVEL_LABELS_FA[3] };
  }
  if (audienceForCustomer(customer) !== 'retail') {
    return { level: 2, labelFa: ACCOUNT_LEVEL_LABELS_FA[2] };
  }
  return { level: 1, labelFa: ACCOUNT_LEVEL_LABELS_FA[1] };
}

export async function createCustomerProfile(
  db: Db,
  userId: string,
  opts?: { type?: CustomerType; city?: string | null },
): Promise<CustomerRow> {
  const [row] = await db
    .insert(customers)
    .values({ userId, type: opts?.type ?? 'retail', city: opts?.city ?? null })
    .returning();
  return row;
}

export type BusinessProfileInput = {
  businessName: string;
  contactPerson?: string | null;
  nationalId?: string | null;
  activityType?: string | null;
  city?: string | null;
  productInterests?: string | null;
  approxMonthlyVolume?: string | null;
  businessDescription?: string | null;
  /** Retail/professional accounts may request wholesale activation. */
  requestWholesale?: boolean;
};

/**
 * Save the business profile. B2B types go to (or stay in) `pending`
 * unless already approved; every type/status change is audit-logged.
 */
export async function saveBusinessProfile(
  db: Db,
  customerId: string,
  userId: string,
  input: BusinessProfileInput,
) {
  const [current] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
  if (!current) return null;

  const type = input.requestWholesale && current.type !== 'manufacturer' && current.type !== 'organization' && current.type !== 'representative'
    ? 'wholesale'
    : current.type;
  const wasApproved = current.wholesaleStatus === 'approved';
  const wholesaleStatus = wasApproved
    ? 'approved'
    : B2B_TYPES.includes(type as (typeof B2B_TYPES)[number])
      ? 'pending'
      : current.wholesaleStatus;

  const [row] = await db
    .update(customers)
    .set({
      businessName: input.businessName,
      contactPerson: input.contactPerson ?? null,
      nationalId: input.nationalId ?? null,
      activityType: input.activityType ?? null,
      city: input.city ?? current.city,
      productInterests: input.productInterests ?? null,
      approxMonthlyVolume: input.approxMonthlyVolume ?? null,
      businessDescription: input.businessDescription ?? null,
      type,
      wholesaleStatus,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customerId))
    .returning();

  if (type !== current.type || wholesaleStatus !== current.wholesaleStatus) {
    await db.insert(auditLogs).values({
      actorUserId: userId,
      action: type !== current.type ? 'customer_type_changed' : 'wholesale_status_changed',
      entityType: 'customer',
      entityId: customerId,
      meta: {
        fromType: current.type,
        toType: type,
        fromStatus: current.wholesaleStatus,
        toStatus: wholesaleStatus,
      },
    });
  }
  return row;
}

/* ------------------------------------------------------------------ favorites */

export async function listFavorites(db: Db, customerId: string) {
  const rows = await db
    .select({ wish: wishlistItems, product: products })
    .from(wishlistItems)
    .innerJoin(products, eq(wishlistItems.productId, products.id))
    .where(eq(wishlistItems.customerId, customerId))
    .orderBy(desc(wishlistItems.createdAt));
  const out = [];
  for (const r of rows) {
    const [media] = await db
      .select()
      .from(productMedia)
      .where(eq(productMedia.productId, r.product.id))
      .orderBy(productMedia.sortOrder)
      .limit(1);
    out.push({ ...r, imageUrl: media?.url ?? null });
  }
  return out;
}

export async function toggleFavorite(
  db: Db,
  customerId: string,
  productId: string,
  variantId?: string | null,
): Promise<boolean> {
  const rows = await db
    .select()
    .from(wishlistItems)
    .where(and(eq(wishlistItems.customerId, customerId), eq(wishlistItems.productId, productId)));
  const existing = rows.find((r) => (r.variantId ?? null) === (variantId ?? null));
  if (existing) {
    await db.delete(wishlistItems).where(eq(wishlistItems.id, existing.id));
    return false;
  }
  await db.insert(wishlistItems).values({ customerId, productId, variantId: variantId ?? null });
  return true;
}

export async function isFavorite(db: Db, customerId: string, productId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: wishlistItems.id })
    .from(wishlistItems)
    .where(and(eq(wishlistItems.customerId, customerId), eq(wishlistItems.productId, productId)))
    .limit(1);
  return Boolean(row);
}

export async function getCustomerByUserId(db: Db, userId: string): Promise<CustomerRow | null> {
  const [row] = await db.select().from(customers).where(eq(customers.userId, userId)).limit(1);
  return row ?? null;
}

export async function listAddresses(db: Db, customerId: string) {
  return db
    .select()
    .from(addresses)
    .where(eq(addresses.customerId, customerId))
    .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));
}

export type NewAddress = {
  title?: string | null;
  province: string;
  city: string;
  postalCode?: string | null;
  line: string;
  phone?: string | null;
  isDefault?: boolean;
};

export async function addAddress(db: Db, customerId: string, input: NewAddress) {
  if (input.isDefault) {
    await db.update(addresses).set({ isDefault: false }).where(eq(addresses.customerId, customerId));
  }
  const [row] = await db
    .insert(addresses)
    .values({
      customerId,
      title: input.title ?? null,
      province: input.province,
      city: input.city,
      postalCode: input.postalCode ?? null,
      line: input.line,
      phone: input.phone ?? null,
      isDefault: Boolean(input.isDefault),
    })
    .returning();
  return row;
}

export async function deleteAddress(db: Db, customerId: string, addressId: string) {
  const { and } = await import('drizzle-orm');
  await db.delete(addresses).where(and(eq(addresses.id, addressId), eq(addresses.customerId, customerId)));
}

export async function setDefaultAddress(db: Db, customerId: string, addressId: string) {
  await db.update(addresses).set({ isDefault: false }).where(eq(addresses.customerId, customerId));
  const { and } = await import('drizzle-orm');
  await db
    .update(addresses)
    .set({ isDefault: true })
    .where(and(eq(addresses.id, addressId), eq(addresses.customerId, customerId)));
}
