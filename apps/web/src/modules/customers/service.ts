import { desc, eq } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { addresses, customers } from '@/db/schema';
import type { Audience } from '@/modules/pricing/service';

export type CustomerRow = typeof customers.$inferSelect;

/** Wholesale pricing applies only to approved wholesale accounts. */
export function audienceForCustomer(customer: CustomerRow | null | undefined): Audience {
  return customer?.type === 'wholesale' && customer.wholesaleStatus === 'approved'
    ? 'wholesale'
    : 'retail';
}

export async function createCustomerProfile(db: Db, userId: string): Promise<CustomerRow> {
  const [row] = await db.insert(customers).values({ userId, type: 'retail' }).returning();
  return row;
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
