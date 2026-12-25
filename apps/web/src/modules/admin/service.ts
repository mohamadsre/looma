import { and, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import {
  auditLogs,
  customerFollowups,
  customers,
  orders,
  products,
  quotationItems,
  quotations,
  users,
} from '@/db/schema';
import type { CustomerType, UserRole, WholesaleStatus } from '@/modules/customers/types';

export const ADMIN_ROLES: UserRole[] = ['sales', 'admin', 'super_admin'];

export function isAdminRole(role: string | null | undefined): boolean {
  return Boolean(role && ADMIN_ROLES.includes(role as UserRole));
}

export type AdminCustomerFilters = {
  type?: string;
  wholesaleStatus?: string;
  q?: string;
};

/** Admin customer list with order aggregates (spend/count/last order). */
export async function listAdminCustomers(db: Db, filters: AdminCustomerFilters) {
  const conditions = [];
  if (filters.type) conditions.push(eq(customers.type, filters.type));
  if (filters.wholesaleStatus) conditions.push(eq(customers.wholesaleStatus, filters.wholesaleStatus));
  if (filters.q?.trim()) {
    const q = `%${filters.q.trim()}%`;
    conditions.push(
      or(ilike(users.name, q), ilike(users.phone, q), ilike(customers.businessName, q)),
    );
  }
  const rows = await db
    .select({
      customer: customers,
      user: users,
      ordersCount: count(orders.id),
      totalSpentToman: sql<number>`coalesce(sum(${orders.totalToman}), 0)`,
      lastOrderAt: sql<Date | null>`max(${orders.createdAt})`,
    })
    .from(customers)
    .leftJoin(users, eq(customers.userId, users.id))
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .groupBy(customers.id, users.id)
    .orderBy(desc(customers.createdAt))
    .limit(100);
  return rows;
}

export async function getAdminCustomer(db: Db, customerId: string) {
  const [row] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
  if (!row) return null;
  const [user] = row.userId
    ? await db.select().from(users).where(eq(users.id, row.userId)).limit(1)
    : [null];
  const customerOrders = await db
    .select()
    .from(orders)
    .where(eq(orders.customerId, customerId))
    .orderBy(desc(orders.createdAt))
    .limit(10);
  const notes = await db
    .select()
    .from(customerFollowups)
    .where(eq(customerFollowups.customerId, customerId))
    .orderBy(desc(customerFollowups.createdAt));
  return { customer: row, user: user ?? null, orders: customerOrders, notes };
}

/** Change customer type/status — always audit-logged (Step B §1). */
export async function setCustomerClassification(
  db: Db,
  actorUserId: string,
  customerId: string,
  patch: { type?: CustomerType; wholesaleStatus?: WholesaleStatus },
) {
  const [current] = await db.select().from(customers).where(eq(customers.id, customerId)).limit(1);
  if (!current) return null;
  const [row] = await db
    .update(customers)
    .set({
      type: patch.type ?? current.type,
      wholesaleStatus: patch.wholesaleStatus ?? current.wholesaleStatus,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customerId))
    .returning();
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_customer_classification_changed',
    entityType: 'customer',
    entityId: customerId,
    meta: {
      fromType: current.type,
      toType: row.type,
      fromStatus: current.wholesaleStatus,
      toStatus: row.wholesaleStatus,
    },
  });
  return row;
}

export async function addCustomerNote(db: Db, actorUserId: string, customerId: string, note: string) {
  const [row] = await db
    .insert(customerFollowups)
    .values({ customerId, authorId: actorUserId, note })
    .returning();
  return row;
}

export async function dashboardStats(db: Db) {
  const [customerRows, pendingRows, quotationRows, orderRows] = await Promise.all([
    db.select({ n: count() }).from(customers),
    db.select({ n: count() }).from(customers).where(eq(customers.wholesaleStatus, 'pending')),
    db.select({ n: count() }).from(quotations).where(eq(quotations.status, 'requested')),
    db.select({ n: count() }).from(orders),
  ]);
  const recentAudit = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(10);
  return {
    customers: customerRows[0]?.n ?? 0,
    wholesalePending: pendingRows[0]?.n ?? 0,
    quotationsRequested: quotationRows[0]?.n ?? 0,
    orders: orderRows[0]?.n ?? 0,
    recentAudit,
  };
}

/** Quotations queue for sales pricing (requested first). */
export async function listAdminQuotations(db: Db) {
  const rows = await db
    .select({ quotation: quotations, item: quotationItems, product: products, customer: customers, user: users })
    .from(quotations)
    .leftJoin(quotationItems, eq(quotationItems.quotationId, quotations.id))
    .leftJoin(products, eq(quotationItems.productId, products.id))
    .leftJoin(customers, eq(quotations.customerId, customers.id))
    .leftJoin(users, eq(customers.userId, users.id))
    .orderBy(desc(quotations.createdAt))
    .limit(50);
  return rows;
}

/** Price a quotation: set per-item unit prices are out of MVP scope —
 *  a single entered total is stored server-side with status `priced`. */
export async function priceQuotation(db: Db, actorUserId: string, quotationId: string, totalToman: number) {
  const [row] = await db
    .update(quotations)
    .set({ totalToman, status: 'priced', updatedAt: new Date() })
    .where(and(eq(quotations.id, quotationId), inArray(quotations.status, ['requested', 'priced'])))
    .returning();
  if (!row) return null;
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'quotation_priced',
    entityType: 'quotation',
    entityId: quotationId,
    meta: { totalToman },
  });
  return row;
}

