import { and, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import {
  auditLogs,
  categories,
  customerFollowups,
  customerPrices,
  customers,
  inventory,
  inventoryMovements,
  lots,
  orders,
  priceTiers,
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



/* ---------------------------------------------------------- products (admin) */

export type AdminProductFilters = { q?: string; categoryId?: string; status?: string };

export async function listAdminProducts(db: Db, filters: AdminProductFilters) {
  const conditions = [];
  if (filters.status) conditions.push(eq(products.status, filters.status));
  if (filters.categoryId) conditions.push(eq(products.categoryId, filters.categoryId));
  if (filters.q?.trim()) {
    const q = `%${filters.q.trim()}%`;
    conditions.push(or(ilike(products.nameFa, q), ilike(products.sku, q), ilike(products.slug, q)));
  }
  const rows = await db
    .select({ product: products, categoryNameFa: categories.nameFa })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(products.updatedAt))
    .limit(100);
  return rows;
}

export async function getAdminProduct(db: Db, productId: string) {
  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product) return null;
  const [tiers, productLots, customerPricesRows, allCategories] = await Promise.all([
    db.select().from(priceTiers).where(eq(priceTiers.productId, productId)).orderBy(priceTiers.audience, priceTiers.unit, priceTiers.minQty),
    db.select().from(lots).where(eq(lots.productId, productId)).orderBy(desc(lots.receivedAt)),
    db.select().from(customerPrices).where(eq(customerPrices.productId, productId)),
    db.select().from(categories).where(eq(categories.isActive, true)).orderBy(categories.sortOrder, categories.nameFa),
  ]);
  const lotIds = productLots.map((l) => l.id);
  const invRows = lotIds.length
    ? await db.select().from(inventory).where(inArray(inventory.lotId, lotIds))
    : [];
  return { product, tiers, lots: productLots, inventoryByLot: new Map(invRows.map((r) => [r.lotId, r])), customerPrices: customerPricesRows, categories: allCategories };
}

export type ProductUpdateInput = {
  nameFa: string;
  categoryId?: string | null;
  composition?: string | null;
  widthCm?: number | null;
  gsm?: number | null;
  weightGrams?: number | null;
  weaveType?: string | null;
  colorFa?: string | null;
  colorCode?: string | null;
  pattern?: string | null;
  texture?: string | null;
  applicationFa?: string | null;
  brandName?: string | null;
  supplySourceType?: string | null;
  moq: number;
  sellingUnits: string[];
  sampleAvailable: boolean;
  careInstructionsFa?: string | null;
  status: string;
  isFeatured: boolean;
};

export async function updateAdminProduct(db: Db, actorUserId: string, productId: string, input: ProductUpdateInput) {
  const [row] = await db
    .update(products)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(products.id, productId))
    .returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'admin_product_updated',
      entityType: 'product',
      entityId: productId,
      meta: { sku: row.sku, status: row.status, supplySourceType: row.supplySourceType },
    });
  }
  return row ?? null;
}

export type TierRowInput = { audience: string; unit: string; minQty: number; priceToman: number };

/** Replace-all tier sets for a product (validated by caller). Audited. */
export async function replaceProductTiers(db: Db, actorUserId: string, productId: string, rows: TierRowInput[]) {
  const seen = new Set<string>();
  const valid = rows.filter((r) => {
    const key = `${r.audience}|${r.unit}|${r.minQty}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return r.minQty >= 1 && r.priceToman >= 0;
  });
  await db.transaction(async (tx) => {
    await tx.delete(priceTiers).where(eq(priceTiers.productId, productId));
    if (valid.length) {
      await tx.insert(priceTiers).values(valid.map((r) => ({ productId, ...r })));
    }
  });
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_product_tiers_replaced',
    entityType: 'product',
    entityId: productId,
    meta: { tiers: valid.length },
  });
  return valid.length;
}

/* --------------------------------------------------------------------- lots */

/** Create a lot; QC-passed lots immediately create physical inventory + movements. */
export async function createAdminLot(
  db: Db,
  actorUserId: string,
  input: { productId: string; lotNo: string; receivedQty: number; purchaseUnitCostToman?: number | null; qcStatus: 'pending' | 'passed' | 'failed'; supplierId?: string | null },
) {
  const [lot] = await db
    .insert(lots)
    .values({
      productId: input.productId,
      supplierId: input.supplierId ?? null,
      lotNo: input.lotNo,
      receivedQty: input.receivedQty,
      purchaseUnitCostToman: input.purchaseUnitCostToman ?? null,
      qcStatus: input.qcStatus,
      receivedAt: new Date(),
    })
    .returning();
  await db.insert(inventoryMovements).values({
    inventoryId: null,
    productId: input.productId,
    lotId: lot.id,
    type: 'receive',
    qtyDelta: input.receivedQty,
    balanceAfter: null,
    referenceType: 'lot',
    referenceId: lot.id,
    note: 'دریافت از پنل مدیریت',
    createdBy: actorUserId,
  });
  if (input.qcStatus === 'passed') {
    await activateLotInventory(db, actorUserId, lot.id, input.productId, input.receivedQty);
  }
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_lot_created',
    entityType: 'lot',
    entityId: lot.id,
    meta: { lotNo: input.lotNo, qcStatus: input.qcStatus, receivedQty: input.receivedQty },
  });
  return lot;
}

async function activateLotInventory(db: Db, actorUserId: string, lotId: string, productId: string, qty: number) {
  const [inv] = await db
    .insert(inventory)
    .values({ productId, lotId, source: 'physical', onHandQty: qty, reservedQty: 0 })
    .returning();
  await db.insert(inventoryMovements).values({
    inventoryId: inv.id,
    productId,
    lotId,
    type: 'qc_pass',
    qtyDelta: 0,
    balanceAfter: qty,
    referenceType: 'lot',
    referenceId: lotId,
    note: 'عبور از کنترل کیفیت (پنل مدیریت)',
    createdBy: actorUserId,
  });
  return inv;
}

/** QC decision on a pending lot. */
export async function setLotQcStatus(db: Db, actorUserId: string, lotId: string, decision: 'passed' | 'failed') {
  const [lot] = await db.select().from(lots).where(eq(lots.id, lotId)).limit(1);
  if (!lot || lot.qcStatus !== 'pending') return null;
  const [row] = await db.update(lots).set({ qcStatus: decision }).where(eq(lots.id, lotId)).returning();
  if (decision === 'passed') {
    await activateLotInventory(db, actorUserId, lotId, lot.productId, lot.receivedQty);
  }
  await db.insert(auditLogs).values({
    actorUserId,
    action: decision === 'passed' ? 'admin_lot_qc_passed' : 'admin_lot_qc_failed',
    entityType: 'lot',
    entityId: lotId,
    meta: { lotNo: lot.lotNo },
  });
  return row;
}

/* --------------------------------------------------- per-customer prices */

export async function listCustomerPrices(db: Db, customerId: string) {
  const rows = await db
    .select({ price: customerPrices, product: products })
    .from(customerPrices)
    .innerJoin(products, eq(customerPrices.productId, products.id))
    .where(eq(customerPrices.customerId, customerId))
    .orderBy(products.sku);
  return rows;
}

export async function setCustomerPrice(
  db: Db,
  actorUserId: string,
  input: { customerId: string; productId: string; unit: string; priceToman: number },
) {
  const [row] = await db
    .insert(customerPrices)
    .values(input)
    .onConflictDoUpdate({
      target: [customerPrices.customerId, customerPrices.productId, customerPrices.unit],
      set: { priceToman: input.priceToman },
    })
    .returning();
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_customer_price_set',
    entityType: 'customer',
    entityId: input.customerId,
    meta: { productId: input.productId, unit: input.unit, priceToman: input.priceToman },
  });
  return row;
}

export async function deleteCustomerPrice(db: Db, actorUserId: string, id: string) {
  const [row] = await db.delete(customerPrices).where(eq(customerPrices.id, id)).returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'admin_customer_price_deleted',
      entityType: 'customer',
      entityId: row.customerId,
      meta: { productId: row.productId, unit: row.unit },
    });
  }
  return row ?? null;
}
