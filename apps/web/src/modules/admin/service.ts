import { and, asc, count, desc, eq, ilike, inArray, not, or, sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import {
  articles,
  auditLogs,
  categories,
  customerFollowups,
  customerPrices,
  customers,
  discounts,
  inventory,
  inventoryMovements,
  lots,
  orderItems,
  orders,
  payments,
  priceTiers,
  productMedia,
  productVariants,
  products,
  quotationItems,
  quotations,
  supplierOffers,
  suppliers,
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

/** Thrown when a tier/customer price would fall below the product's minimum allowed sale price. */
export class MinPriceViolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MinPriceViolationError';
  }
}

const MIN_PRICE_MESSAGE = 'قیمت واردشده کمتر از حداقل قیمت مجاز فروش این کالا است و ذخیره نشد.';

function assertAboveMinPrice(minSalePriceToman: number | null, priceToman: number) {
  if (minSalePriceToman != null && priceToman < minSalePriceToman) {
    throw new MinPriceViolationError(MIN_PRICE_MESSAGE);
  }
}

export async function getAdminProduct(db: Db, productId: string) {
  const [product] = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (!product) return null;
  const [tiers, productLots, customerPricesRows, allCategories, offerRows, mediaRows, variantRows] = await Promise.all([
    db.select().from(priceTiers).where(eq(priceTiers.productId, productId)).orderBy(priceTiers.audience, priceTiers.unit, priceTiers.minQty),
    db.select().from(lots).where(eq(lots.productId, productId)).orderBy(desc(lots.receivedAt)),
    db.select().from(customerPrices).where(eq(customerPrices.productId, productId)),
    db.select().from(categories).where(eq(categories.isActive, true)).orderBy(categories.sortOrder, categories.nameFa),
    db
      .select({ offer: supplierOffers, supplier: suppliers })
      .from(supplierOffers)
      .innerJoin(suppliers, eq(supplierOffers.supplierId, suppliers.id))
      .where(eq(supplierOffers.productId, productId))
      .orderBy(supplierOffers.verificationStatus, suppliers.name),
    db.select().from(productMedia).where(eq(productMedia.productId, productId)).orderBy(productMedia.sortOrder),
    db
      .select()
      .from(productVariants)
      .where(eq(productVariants.productId, productId))
      .orderBy(productVariants.sortOrder),
  ]);
  const lotIds = productLots.map((l) => l.id);
  const invRows = lotIds.length
    ? await db.select().from(inventory).where(inArray(inventory.lotId, lotIds))
    : [];
  return { product, tiers, lots: productLots, inventoryByLot: new Map(invRows.map((r) => [r.lotId, r])), customerPrices: customerPricesRows, categories: allCategories, offers: offerRows, media: mediaRows, variants: variantRows };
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
  descriptionFa?: string | null;
  sizeFa?: string | null;
  seasonFa?: string | null;
  orderStep?: number;
  wholesaleEnabled?: boolean;
  status: string;
  isFeatured: boolean;
  minSalePriceToman?: number | null;
};

export async function updateAdminProduct(db: Db, actorUserId: string, productId: string, input: ProductUpdateInput) {
  // Raising the floor above an existing tier/customer price is blocked —
  // fix the low prices first (owner decision: hard block below the floor).
  if (input.minSalePriceToman != null) {
    const [tierRows, custRows] = await Promise.all([
      db.select({ priceToman: priceTiers.priceToman, unit: priceTiers.unit }).from(priceTiers).where(eq(priceTiers.productId, productId)),
      db.select({ priceToman: customerPrices.priceToman, unit: customerPrices.unit }).from(customerPrices).where(eq(customerPrices.productId, productId)),
    ]);
    // Sample prices are promotional (below cost by design) and exempt from the floor.
    const below = [...tierRows, ...custRows].some(
      (r) => r.unit !== 'sample' && r.priceToman < (input.minSalePriceToman as number),
    );
    if (below) throw new MinPriceViolationError(MIN_PRICE_MESSAGE);
  }
  const [row] = await db
    .update(products)
    .set({ ...input, updatedAt: new Date(), catalogUpdatedAt: new Date() })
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
  const [product] = await db
    .select({ minSalePriceToman: products.minSalePriceToman })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  for (const r of rows) {
    if (r.unit === 'sample') continue;
    assertAboveMinPrice(product?.minSalePriceToman ?? null, r.priceToman);
  }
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
  input: { productId: string; lotNo: string; receivedQty: number; purchaseUnitCostToman?: number | null; qcStatus: 'pending' | 'passed' | 'failed'; supplierId?: string | null; locationFa?: string | null },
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
      locationFa: input.locationFa ?? null,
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
  const [product] = await db
    .select({ minSalePriceToman: products.minSalePriceToman })
    .from(products)
    .where(eq(products.id, input.productId))
    .limit(1);
  if (input.unit !== 'sample') {
    assertAboveMinPrice(product?.minSalePriceToman ?? null, input.priceToman);
  }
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

/* ------------------------------------------------------- suppliers/offers */

export type SupplierInput = {
  name: string;
  contactName?: string | null;
  phone?: string | null;
  email?: string | null;
  paymentTerms?: string | null;
  leadTimeDays?: number | null;
  reliabilityNotes?: string | null;
};

export async function listSuppliers(db: Db) {
  const [rows, counts] = await Promise.all([
    db.select().from(suppliers).orderBy(suppliers.name),
    db
      .select({ supplierId: supplierOffers.supplierId, count: count() })
      .from(supplierOffers)
      .groupBy(supplierOffers.supplierId),
  ]);
  const countBySupplier = new Map(counts.map((c) => [c.supplierId, c.count]));
  return rows.map((supplier) => ({ supplier, offersCount: countBySupplier.get(supplier.id) ?? 0 }));
}

export async function getSupplierDetail(db: Db, supplierId: string) {
  const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, supplierId)).limit(1);
  if (!supplier) return null;
  const offers = await db
    .select({ offer: supplierOffers, product: products })
    .from(supplierOffers)
    .innerJoin(products, eq(supplierOffers.productId, products.id))
    .where(eq(supplierOffers.supplierId, supplierId))
    .orderBy(products.sku);
  return { supplier, offers };
}

export async function createSupplier(db: Db, actorUserId: string, input: SupplierInput) {
  const [row] = await db.insert(suppliers).values(input).returning();
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'supplier_created',
    entityType: 'supplier',
    entityId: row.id,
    meta: { name: row.name },
  });
  return row;
}

export async function updateSupplier(db: Db, actorUserId: string, supplierId: string, input: SupplierInput) {
  const [row] = await db
    .update(suppliers)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(suppliers.id, supplierId))
    .returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'supplier_updated',
      entityType: 'supplier',
      entityId: supplierId,
      meta: { name: row.name },
    });
  }
  return row ?? null;
}

export type OfferInput = {
  productId: string;
  supplierId: string;
  source: string;
  purchasePriceToman?: number | null;
  reportedAvailableQty?: number | null;
  minPurchaseQty: number;
  leadTimeDays?: number | null;
  notes?: string | null;
};

export async function createOffer(db: Db, actorUserId: string, input: OfferInput) {
  const [row] = await db
    .insert(supplierOffers)
    .values({ ...input, verificationStatus: 'pending', lastVerifiedAt: null })
    .returning();
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'supplier_offer_created',
    entityType: 'supplier_offer',
    entityId: row.id,
    meta: { productId: row.productId, supplierId: row.supplierId, reportedAvailableQty: row.reportedAvailableQty },
  });
  return row;
}

export async function updateOffer(
  db: Db,
  actorUserId: string,
  offerId: string,
  input: Omit<OfferInput, 'productId' | 'supplierId'>,
) {
  const [row] = await db
    .update(supplierOffers)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(supplierOffers.id, offerId))
    .returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'supplier_offer_updated',
      entityType: 'supplier_offer',
      entityId: offerId,
      meta: { reportedAvailableQty: row.reportedAvailableQty, purchasePriceToman: row.purchasePriceToman },
    });
  }
  return row ?? null;
}

/** Verification decision — verified offers stamp lastVerifiedAt (freshness window applies). */
export async function setOfferVerification(
  db: Db,
  actorUserId: string,
  offerId: string,
  status: 'pending' | 'verified' | 'rejected',
) {
  const [row] = await db
    .update(supplierOffers)
    .set({
      verificationStatus: status,
      lastVerifiedAt: status === 'verified' ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(supplierOffers.id, offerId))
    .returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: `supplier_offer_${status === 'verified' ? 'verified' : status === 'rejected' ? 'rejected' : 'reset_pending'}`,
      entityType: 'supplier_offer',
      entityId: offerId,
      meta: { productId: row.productId, supplierId: row.supplierId, reportedAvailableQty: row.reportedAvailableQty },
    });
  }
  return row ?? null;
}

/* ------------------------------------------------------------ admin orders */

export type AdminOrderFilters = { status?: string; q?: string };

export async function listAdminOrders(db: Db, filters: AdminOrderFilters, limit = 60) {
  const conditions = [];
  if (filters.status) conditions.push(eq(orders.status, filters.status));
  if (filters.q) {
    const pattern = `%${filters.q}%`;
    conditions.push(
      or(
        ilike(orders.trackingCode, pattern),
        ilike(customers.businessName, pattern),
        ilike(users.phone, pattern),
      ) ?? sql`true`,
    );
  }
  return db
    .select({
      order: orders,
      businessName: customers.businessName,
      customerType: customers.type,
      phone: users.phone,
      customerName: users.name,
    })
    .from(orders)
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .leftJoin(users, eq(orders.userId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(limit);
}

export async function getAdminOrder(db: Db, orderId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;
  const [itemRows, customerRows, paymentRows] = await Promise.all([
    db
      .select({ item: orderItems, sku: products.sku, nameFa: products.nameFa })
      .from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, orderId))
      .orderBy(orderItems.id),
    db
      .select({ customer: customers, user: users })
      .from(customers)
      .leftJoin(users, eq(customers.userId, users.id))
      .where(eq(customers.id, order.customerId))
      .limit(1),
    db.select().from(payments).where(eq(payments.orderId, orderId)).orderBy(payments.createdAt),
  ]);
  return { order, items: itemRows, customer: customerRows[0] ?? null, payments: paymentRows };
}

export type AdminOrderUpdateInput = {
  status?: string;
  carrierFa?: string | null;
  trackingCode?: string | null;
};

export async function updateAdminOrder(
  db: Db,
  actorUserId: string,
  orderId: string,
  input: AdminOrderUpdateInput,
) {
  const [current] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!current) return null;
  const now = new Date();
  const set: Partial<typeof orders.$inferInsert> = { updatedAt: now };
  if (input.status !== undefined) set.status = input.status;
  if (input.carrierFa !== undefined) set.carrierFa = input.carrierFa;
  if (input.trackingCode !== undefined) set.trackingCode = input.trackingCode;
  if (input.status === 'shipped' && !current.shippedAt) set.shippedAt = now;
  if (input.status === 'delivered') {
    if (!current.shippedAt) set.shippedAt = now;
    if (!current.deliveredAt) set.deliveredAt = now;
  }
  const [row] = await db.update(orders).set(set).where(eq(orders.id, orderId)).returning();
  if (input.status !== undefined && input.status !== current.status) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'order_status_changed',
      entityType: 'order',
      entityId: orderId,
      meta: { from: current.status, to: input.status },
    });
  }
  const trackingChanged =
    (input.carrierFa !== undefined && (input.carrierFa ?? null) !== (current.carrierFa ?? null)) ||
    (input.trackingCode !== undefined && (input.trackingCode ?? null) !== (current.trackingCode ?? null));
  if (trackingChanged) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'order_tracking_updated',
      entityType: 'order',
      entityId: orderId,
      meta: { carrierFa: row?.carrierFa ?? null, trackingCode: row?.trackingCode ?? null },
    });
  }
  return row ?? null;
}

/** Record a manual payment (gateway still disabled) and refresh paymentStatus. */
export async function recordManualPayment(
  db: Db,
  actorUserId: string,
  orderId: string,
  input: { amountToman: number; note?: string | null },
) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!order) return null;
  const [payment] = await db
    .insert(payments)
    .values({
      orderId,
      provider: 'manual',
      providerRef: input.note ?? null,
      amountToman: input.amountToman,
      status: 'paid',
    })
    .returning();
  const paidRows = await db
    .select({ amountToman: payments.amountToman })
    .from(payments)
    .where(and(eq(payments.orderId, orderId), eq(payments.status, 'paid')));
  const paidSum = paidRows.reduce((sum, r) => sum + r.amountToman, 0);
  await db
    .update(orders)
    .set({ paymentStatus: paidSum >= order.totalToman ? 'paid' : 'pending', updatedAt: new Date() })
    .where(eq(orders.id, orderId));
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'payment_recorded_manual',
    entityType: 'order',
    entityId: orderId,
    meta: { amountToman: input.amountToman, paidSum, totalToman: order.totalToman },
  });
  return payment;
}

/* ---------------------------------------------------------- credit terms */

export async function setCustomerCreditTerms(
  db: Db,
  actorUserId: string,
  customerId: string,
  input: { creditLimitToman: number | null; monthlyQuotaToman: number | null; creditTermsFa: string | null },
) {
  const [row] = await db
    .update(customers)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(customers.id, customerId))
    .returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'customer_credit_terms_updated',
      entityType: 'customer',
      entityId: customerId,
      meta: {
        creditLimitToman: row.creditLimitToman,
        monthlyQuotaToman: row.monthlyQuotaToman,
      },
    });
  }
  return row ?? null;
}

/* ---------------------------------------------------------- product media */

async function touchCatalog(db: Db, productId: string) {
  await db.update(products).set({ catalogUpdatedAt: new Date() }).where(eq(products.id, productId));
}

async function clearCatalogHeroes(db: Db, productId: string, variantId: string | null, exceptMediaId?: string) {
  const conditions = [eq(productMedia.productId, productId), eq(productMedia.isCatalogHero, true)];
  conditions.push(variantId ? eq(productMedia.variantId, variantId) : sql`${productMedia.variantId} IS NULL`);
  if (exceptMediaId) conditions.push(not(eq(productMedia.id, exceptMediaId)));
  await db.update(productMedia).set({ isCatalogHero: false }).where(and(...conditions));
}

export async function addProductMedia(
  db: Db,
  actorUserId: string,
  productId: string,
  input: { kind: string; url: string; altFa: string | null; variantId: string | null; isCatalogHero: boolean },
) {
  const existing = await db
    .select({ id: productMedia.id })
    .from(productMedia)
    .where(eq(productMedia.productId, productId));
  const row = await db.transaction(async (tx) => {
    if (input.isCatalogHero) {
      await clearCatalogHeroes(tx, productId, input.variantId);
    }
    const [inserted] = await tx
      .insert(productMedia)
      .values({
        productId,
        kind: input.kind,
        url: input.url,
        altFa: input.altFa,
        variantId: input.variantId,
        isCatalogHero: input.isCatalogHero,
        sortOrder: existing.length,
      })
      .returning();
    return inserted;
  });
  await touchCatalog(db, productId);
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_media_added',
    entityType: 'product',
    entityId: productId,
    meta: { mediaId: row.id, kind: input.kind, variantId: input.variantId, isCatalogHero: input.isCatalogHero },
  });
  return row;
}

export async function deleteProductMedia(db: Db, actorUserId: string, mediaId: string) {
  const [row] = await db.delete(productMedia).where(eq(productMedia.id, mediaId)).returning();
  if (row) {
    await touchCatalog(db, row.productId);
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'admin_media_deleted',
      entityType: 'product',
      entityId: row.productId,
      meta: { mediaId, kind: row.kind },
    });
  }
  return row ?? null;
}

export async function setMediaCatalogHero(db: Db, actorUserId: string, mediaId: string, on: boolean) {
  const [current] = await db.select().from(productMedia).where(eq(productMedia.id, mediaId)).limit(1);
  if (!current) return null;
  await db.transaction(async (tx) => {
    if (on) await clearCatalogHeroes(tx, current.productId, current.variantId, mediaId);
    await tx.update(productMedia).set({ isCatalogHero: on }).where(eq(productMedia.id, mediaId));
  });
  await touchCatalog(db, current.productId);
  await db.insert(auditLogs).values({
    actorUserId,
    action: on ? 'admin_media_catalog_hero_set' : 'admin_media_catalog_hero_cleared',
    entityType: 'product',
    entityId: current.productId,
    meta: { mediaId, variantId: current.variantId },
  });
  return { ...current, isCatalogHero: on };
}

export async function setMediaVariant(db: Db, actorUserId: string, mediaId: string, variantId: string | null) {
  const [current] = await db.select().from(productMedia).where(eq(productMedia.id, mediaId)).limit(1);
  if (!current) return null;
  await db.transaction(async (tx) => {
    if (current.isCatalogHero) {
      // Moving a hero into another scope: it must not leave two heroes there.
      await clearCatalogHeroes(tx, current.productId, variantId, mediaId);
    }
    await tx.update(productMedia).set({ variantId }).where(eq(productMedia.id, mediaId));
  });
  await touchCatalog(db, current.productId);
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_media_variant_changed',
    entityType: 'product',
    entityId: current.productId,
    meta: { mediaId, fromVariantId: current.variantId, variantId },
  });
  return { ...current, variantId };
}

export async function moveProductMedia(db: Db, actorUserId: string, mediaId: string, direction: 'up' | 'down') {
  const [current] = await db.select().from(productMedia).where(eq(productMedia.id, mediaId)).limit(1);
  if (!current) return null;
  const siblings = await db
    .select()
    .from(productMedia)
    .where(eq(productMedia.productId, current.productId))
    .orderBy(productMedia.sortOrder, productMedia.id);
  const idx = siblings.findIndex((m) => m.id === mediaId);
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return current;
  const other = siblings[swapIdx];
  await db.transaction(async (tx) => {
    await tx.update(productMedia).set({ sortOrder: other.sortOrder }).where(eq(productMedia.id, current.id));
    await tx.update(productMedia).set({ sortOrder: current.sortOrder }).where(eq(productMedia.id, other.id));
  });
  await touchCatalog(db, current.productId);
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_media_reordered',
    entityType: 'product',
    entityId: current.productId,
    meta: { mediaId, direction },
  });
  return current;
}

export async function updateCatalogSettings(
  db: Db,
  actorUserId: string,
  productId: string,
  input: { enabled: boolean; template: string },
) {
  const [row] = await db
    .update(products)
    .set({ catalogEnabled: input.enabled, catalogTemplate: input.template, catalogUpdatedAt: new Date() })
    .where(eq(products.id, productId))
    .returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'admin_catalog_settings_changed',
      entityType: 'product',
      entityId: productId,
      meta: { enabled: input.enabled, template: input.template },
    });
  }
  return row ?? null;
}

/* --------------------------------------------------------------- articles */

export async function setArticleAudience(db: Db, actorUserId: string, articleId: string, audience: string) {
  const [row] = await db
    .update(articles)
    .set({ audience, updatedAt: new Date() })
    .where(eq(articles.id, articleId))
    .returning();
  if (row) {
    await db.insert(auditLogs).values({
      actorUserId,
      action: 'admin_article_audience_changed',
      entityType: 'article',
      entityId: articleId,
      meta: { audience },
    });
  }
  return row ?? null;
}

export async function setArticleStatus(db: Db, actorUserId: string, articleId: string, status: string) {
  const [current] = await db.select().from(articles).where(eq(articles.id, articleId)).limit(1);
  if (!current) return null;
  const [row] = await db
    .update(articles)
    .set({
      status,
      publishedAt: status === 'published' && !current.publishedAt ? new Date() : current.publishedAt,
      updatedAt: new Date(),
    })
    .where(eq(articles.id, articleId))
    .returning();
  await db.insert(auditLogs).values({
    actorUserId,
    action: 'admin_article_status_changed',
    entityType: 'article',
    entityId: articleId,
    meta: { status },
  });
  return row ?? null;
}

/* ------------------------------------------------- category administration */

export class CategoryError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

/** URL-safe latin slug: lowercase words joined by single hyphens. */
export const CATEGORY_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type CategoryInput = {
  nameFa: string;
  nameEn?: string | null;
  slug: string;
  descriptionFa?: string | null;
  parentId?: string | null;
  sortOrder?: number;
  isActive?: boolean;
  showInMenu?: boolean;
  imageUrl?: string | null;
  imageAltFa?: string | null;
  seoTitleFa?: string | null;
  seoDescFa?: string | null;
};

/**
 * Pure cycle check: would giving `categoryId` the parent `newParentId`
 * create a loop? True when newParentId is the category itself or one of
 * its descendants (walking up from newParentId reaches categoryId), or
 * when the existing chain is already corrupt (fail closed).
 */
export function wouldCreateCycle(
  all: { id: string; parentId: string | null }[],
  categoryId: string,
  newParentId: string | null,
): boolean {
  if (!newParentId) return false;
  if (newParentId === categoryId) return true;
  const byId = new Map(all.map((c) => [c.id, c]));
  let current = byId.get(newParentId);
  const seen = new Set<string>();
  while (current) {
    if (current.id === categoryId) return true;
    if (seen.has(current.id)) return true;
    seen.add(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return false;
}

export type AdminCategoryRow = typeof categories.$inferSelect & {
  directProductCount: number;
  directChildCount: number;
};

/** All categories (any status) with direct product/child counts, display order. */
export async function listAdminCategories(db: Db): Promise<AdminCategoryRow[]> {
  const [cats, counts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.nameFa)),
    db
      .select({ categoryId: products.categoryId, n: count() })
      .from(products)
      .groupBy(products.categoryId),
  ]);
  const countByCat = new Map(
    counts.filter((r) => r.categoryId).map((r) => [r.categoryId as string, Number(r.n)]),
  );
  const childCount = new Map<string, number>();
  for (const c of cats) {
    if (c.parentId) childCount.set(c.parentId, (childCount.get(c.parentId) ?? 0) + 1);
  }
  return cats.map((c) => ({
    ...c,
    directProductCount: countByCat.get(c.id) ?? 0,
    directChildCount: childCount.get(c.id) ?? 0,
  }));
}

async function assertSlugAvailable(db: Db, slug: string, excludeId?: string) {
  if (!CATEGORY_SLUG_RE.test(slug)) {
    throw new CategoryError('invalid_slug', 'نامک فقط می‌تواند شامل حروف لاتین کوچک، عدد و خط تیره باشد.');
  }
  const [row] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);
  if (row && row.id !== excludeId) {
    throw new CategoryError('slug_taken', 'این نامک قبلاً استفاده شده است؛ نامک دیگری انتخاب کنید.');
  }
}

async function assertValidParent(
  db: Db,
  categoryId: string | null,
  parentId: string | null,
) {
  if (!parentId) return;
  const all = await db
    .select({ id: categories.id, parentId: categories.parentId })
    .from(categories);
  if (!all.some((c) => c.id === parentId)) {
    throw new CategoryError('invalid_parent', 'دستهٔ والد انتخاب‌شده یافت نشد.');
  }
  if (categoryId && wouldCreateCycle(all, categoryId, parentId)) {
    throw new CategoryError(
      'cycle_detected',
      'این انتخاب باعث چرخه در ساختار دسته‌ها می‌شود؛ والد دیگری انتخاب کنید.',
    );
  }
}

async function auditCategory(
  db: Db,
  actorUserId: string,
  action: string,
  categoryId: string,
  meta: Record<string, unknown>,
) {
  await db.insert(auditLogs).values({
    actorUserId,
    action,
    entityType: 'category',
    entityId: categoryId,
    meta,
  });
}

export async function createCategory(db: Db, actorUserId: string, input: CategoryInput) {
  await assertSlugAvailable(db, input.slug);
  await assertValidParent(db, null, input.parentId ?? null);
  const [row] = await db
    .insert(categories)
    .values({
      nameFa: input.nameFa,
      nameEn: input.nameEn ?? null,
      slug: input.slug,
      descriptionFa: input.descriptionFa ?? null,
      parentId: input.parentId ?? null,
      sortOrder: input.sortOrder ?? 0,
      isActive: input.isActive ?? true,
      showInMenu: input.showInMenu ?? true,
      imageUrl: input.imageUrl ?? null,
      imageAltFa: input.imageAltFa ?? null,
      seoTitleFa: input.seoTitleFa ?? null,
      seoDescFa: input.seoDescFa ?? null,
    })
    .returning();
  await auditCategory(db, actorUserId, 'admin_category_created', row.id, { slug: row.slug });
  return row;
}

export async function updateCategory(
  db: Db,
  actorUserId: string,
  categoryId: string,
  input: CategoryInput,
) {
  const [current] = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  if (!current) throw new CategoryError('not_found', 'دسته یافت نشد.');
  await assertSlugAvailable(db, input.slug, categoryId);
  await assertValidParent(db, categoryId, input.parentId ?? null);

  const [row] = await db
    .update(categories)
    .set({
      nameFa: input.nameFa,
      nameEn: input.nameEn ?? null,
      slug: input.slug,
      descriptionFa: input.descriptionFa ?? null,
      parentId: input.parentId ?? null,
      sortOrder: input.sortOrder ?? current.sortOrder,
      isActive: input.isActive ?? current.isActive,
      showInMenu: input.showInMenu ?? current.showInMenu,
      imageUrl: input.imageUrl ?? null,
      imageAltFa: input.imageAltFa ?? null,
      seoTitleFa: input.seoTitleFa ?? null,
      seoDescFa: input.seoDescFa ?? null,
      updatedAt: new Date(),
    })
    .where(eq(categories.id, categoryId))
    .returning();
  await auditCategory(db, actorUserId, 'admin_category_updated', categoryId, {
    slug: row.slug,
    fromSlug: current.slug,
    parentId: row.parentId,
    isActive: row.isActive,
  });
  return row;
}

/** Activate/deactivate without touching products or orders. */
export async function setCategoryActive(
  db: Db,
  actorUserId: string,
  categoryId: string,
  isActive: boolean,
) {
  const [current] = await db
    .select({ id: categories.id, isActive: categories.isActive })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  if (!current) throw new CategoryError('not_found', 'دسته یافت نشد.');
  const [row] = await db
    .update(categories)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(categories.id, categoryId))
    .returning();
  await auditCategory(
    db,
    actorUserId,
    isActive ? 'admin_category_activated' : 'admin_category_deactivated',
    categoryId,
    { from: current.isActive, to: isActive },
  );
  return row;
}

/**
 * Hard delete is allowed ONLY for an empty leaf category (no products, no
 * children). Anything else must be deactivated or emptied first — product
 * and order history is never destroyed by category management.
 */
export async function deleteCategory(db: Db, actorUserId: string, categoryId: string) {
  const [current] = await db.select().from(categories).where(eq(categories.id, categoryId)).limit(1);
  if (!current) throw new CategoryError('not_found', 'دسته یافت نشد.');
  const [childRow] = await db
    .select({ n: count() })
    .from(categories)
    .where(eq(categories.parentId, categoryId));
  if (Number(childRow?.n ?? 0) > 0) {
    throw new CategoryError(
      'has_children',
      'این دسته زیر‌دسته دارد؛ ابتدا زیر‌دسته‌ها را به دستهٔ دیگری منتقل کنید.',
    );
  }
  const [productRow] = await db
    .select({ n: count() })
    .from(products)
    .where(eq(products.categoryId, categoryId));
  if (Number(productRow?.n ?? 0) > 0) {
    throw new CategoryError(
      'has_products',
      'این دسته محصول دارد؛ ابتدا محصولات را به دستهٔ دیگری منتقل کنید یا دسته را غیرفعال کنید.',
    );
  }
  await db.delete(categories).where(eq(categories.id, categoryId));
  await auditCategory(db, actorUserId, 'admin_category_deleted', categoryId, {
    slug: current.slug,
  });
  return current;
}

/* ------------------------------------------- discount administration */

export class DiscountError extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export type DiscountInput = {
  code: string;
  kind: 'percent' | 'fixed';
  percent?: number | null;
  amountToman?: number | null;
  audience?: string | null; // null=all | retail | wholesale (legacy matching)
  activeFrom?: Date | null;
  activeUntil?: Date | null;
  minSubtotalToman?: number | null;
  maxUses?: number | null;
  maxUsesPerCustomer?: number | null;
  noteFa?: string | null;
  isActive?: boolean;
};

/** Codes are case-insensitive: normalized to uppercase everywhere. */
export function normalizeDiscountCode(code: string): string {
  return code.trim().toUpperCase();
}

export type DiscountComputedStatus =
  | 'active'
  | 'scheduled'
  | 'expired'
  | 'disabled'
  | 'exhausted';

export function discountComputedStatus(
  row: {
    isActive: boolean;
    activeFrom: Date | null;
    activeUntil: Date | null;
    maxUses: number | null;
    usedCount: number;
  },
  now: Date = new Date(),
): DiscountComputedStatus {
  if (!row.isActive) return 'disabled';
  if (row.activeUntil && row.activeUntil < now) return 'expired';
  if (row.activeFrom && row.activeFrom > now) return 'scheduled';
  if (row.maxUses != null && row.usedCount >= row.maxUses) return 'exhausted';
  return 'active';
}

const DISCOUNT_CODE_RE = /^[A-Z0-9_-]{3,40}$/;

function assertDiscountInput(input: DiscountInput) {
  if (!DISCOUNT_CODE_RE.test(normalizeDiscountCode(input.code))) {
    throw new DiscountError(
      'invalid_code',
      'کد تخفیف باید ۳ تا ۴۰ کاراکتر و شامل حروف لاتین، عدد، خط تیره یا underscore باشد.',
    );
  }
  if (input.kind === 'percent') {
    if (input.percent == null || !Number.isInteger(input.percent) || input.percent < 1 || input.percent > 100) {
      throw new DiscountError('invalid_percent', 'درصد تخفیف باید عددی صحیح بین ۱ تا ۱۰۰ باشد.');
    }
  } else if (
    input.amountToman == null ||
    !Number.isInteger(input.amountToman) ||
    input.amountToman < 1
  ) {
    throw new DiscountError('invalid_amount', 'مبلغ تخفیف ثابت باید حداقل ۱ تومان باشد.');
  }
  if (
    input.activeFrom &&
    input.activeUntil &&
    input.activeUntil.getTime() <= input.activeFrom.getTime()
  ) {
    throw new DiscountError('invalid_dates', 'تاریخ پایان باید بعد از تاریخ شروع باشد.');
  }
  if (input.minSubtotalToman != null && input.minSubtotalToman < 0) {
    throw new DiscountError('invalid_min_subtotal', 'حداقل مبلغ سفارش نمی‌تواند منفی باشد.');
  }
  if (input.maxUses != null && input.maxUses < 1) {
    throw new DiscountError('invalid_max_uses', 'سقف استفاده باید حداقل ۱ باشد.');
  }
  if (input.maxUsesPerCustomer != null && input.maxUsesPerCustomer < 1) {
    throw new DiscountError('invalid_max_uses', 'سقف استفاده برای هر مشتری باید حداقل ۱ باشد.');
  }
  if (
    input.audience != null &&
    input.audience !== 'retail' &&
    input.audience !== 'wholesale'
  ) {
    throw new DiscountError('invalid_audience', 'مخاطب کد تخفیف معتبر نیست.');
  }
}

async function assertDiscountCodeAvailable(db: Db, code: string, excludeId?: string) {
  const [row] = await db
    .select({ id: discounts.id })
    .from(discounts)
    .where(eq(discounts.code, code))
    .limit(1);
  if (row && row.id !== excludeId) {
    throw new DiscountError('code_taken', 'این کد تخفیف قبلاً ثبت شده است.');
  }
}

async function auditDiscount(
  db: Db,
  actorUserId: string,
  action: string,
  discountId: string,
  meta: Record<string, unknown>,
) {
  await db.insert(auditLogs).values({
    actorUserId,
    action,
    entityType: 'discount',
    entityId: discountId,
    meta,
  });
}

export type AdminDiscountRow = typeof discounts.$inferSelect & {
  computedStatus: DiscountComputedStatus;
};

export async function listAdminDiscounts(
  db: Db,
  opts: { q?: string; status?: string; sort?: string; page?: number; pageSize?: number } = {},
): Promise<{ rows: AdminDiscountRow[]; total: number; page: number; pageCount: number }> {
  const q = (opts.q ?? '').trim();
  const all = await db
    .select()
    .from(discounts)
    .where(q ? ilike(discounts.code, `%${q}%`) : undefined)
    .orderBy(desc(discounts.createdAt));
  const now = new Date();
  let rows: AdminDiscountRow[] = all.map((r) => ({
    ...r,
    computedStatus: discountComputedStatus(r, now),
  }));
  const status = opts.status ?? '';
  if (status === 'active') rows = rows.filter((r) => r.isActive && r.computedStatus !== 'expired');
  else if (status === 'inactive') rows = rows.filter((r) => !r.isActive);
  else if (status === 'expired') rows = rows.filter((r) => r.computedStatus === 'expired');

  const by: Record<string, (a: AdminDiscountRow, b: AdminDiscountRow) => number> = {
    newest: (a, b) => +b.createdAt - +a.createdAt,
    oldest: (a, b) => +a.createdAt - +b.createdAt,
    code: (a, b) => a.code.localeCompare(b.code),
    used: (a, b) => b.usedCount - a.usedCount,
  };
  rows.sort(by[opts.sort ?? 'newest'] ?? by.newest);

  const pageSize = Math.min(Math.max(opts.pageSize ?? 20, 1), 100);
  const page = Math.max(opts.page ?? 1, 1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  return {
    rows: rows.slice((page - 1) * pageSize, page * pageSize),
    total: rows.length,
    page: Math.min(page, pageCount),
    pageCount,
  };
}

export async function getAdminDiscountDetail(db: Db, discountId: string) {
  const [row] = await db.select().from(discounts).where(eq(discounts.id, discountId)).limit(1);
  if (!row) return null;
  // "Successful sale" from the real model: paid orders that were not
  // cancelled/refunded afterwards. Unpaid/pending orders are NOT sales.
  const [stats] = await db
    .select({
      successfulOrders: sql`count(*) filter (where ${orders.paymentStatus} = 'paid' and ${orders.status} not in ('cancelled', 'refunded'))`,
      successfulDiscountToman: sql`coalesce(sum(${orders.discountToman}) filter (where ${orders.paymentStatus} = 'paid' and ${orders.status} not in ('cancelled', 'refunded')), 0)`,
      successfulSalesToman: sql`coalesce(sum(${orders.totalToman}) filter (where ${orders.paymentStatus} = 'paid' and ${orders.status} not in ('cancelled', 'refunded')), 0)`,
    })
    .from(orders)
    .where(eq(orders.discountCode, row.code));
  const [allCount] = await db
    .select({ n: count() })
    .from(orders)
    .where(eq(orders.discountCode, row.code));
  return {
    discount: { ...row, computedStatus: discountComputedStatus(row) },
    stats: {
      usedCount: row.usedCount,
      ordersWithCode: Number(allCount?.n ?? 0),
      successfulOrders: Number(stats?.successfulOrders ?? 0),
      successfulDiscountToman: Number(stats?.successfulDiscountToman ?? 0),
      successfulSalesToman: Number(stats?.successfulSalesToman ?? 0),
    },
  };
}

export async function createDiscount(db: Db, actorUserId: string, input: DiscountInput) {
  assertDiscountInput(input);
  const code = normalizeDiscountCode(input.code);
  await assertDiscountCodeAvailable(db, code);
  const [row] = await db
    .insert(discounts)
    .values({
      code,
      kind: input.kind,
      percent: input.kind === 'percent' ? (input.percent as number) : 0,
      amountToman: input.kind === 'fixed' ? (input.amountToman as number) : null,
      audience: input.audience ?? null,
      activeFrom: input.activeFrom ?? null,
      activeUntil: input.activeUntil ?? null,
      minSubtotalToman: input.minSubtotalToman ?? null,
      maxUses: input.maxUses ?? null,
      maxUsesPerCustomer: input.maxUsesPerCustomer ?? null,
      noteFa: input.noteFa ?? null,
      isActive: input.isActive ?? true,
    })
    .returning();
  await auditDiscount(db, actorUserId, 'admin_discount_created', row.id, { code: row.code });
  return row;
}

export async function updateDiscount(
  db: Db,
  actorUserId: string,
  discountId: string,
  input: DiscountInput,
) {
  assertDiscountInput(input);
  const [current] = await db.select().from(discounts).where(eq(discounts.id, discountId)).limit(1);
  if (!current) throw new DiscountError('not_found', 'کد تخفیف یافت نشد.');
  const code = normalizeDiscountCode(input.code);
  await assertDiscountCodeAvailable(db, code, discountId);
  const [row] = await db
    .update(discounts)
    .set({
      code,
      kind: input.kind,
      percent: input.kind === 'percent' ? (input.percent as number) : 0,
      amountToman: input.kind === 'fixed' ? (input.amountToman as number) : null,
      audience: input.audience ?? null,
      activeFrom: input.activeFrom ?? null,
      activeUntil: input.activeUntil ?? null,
      minSubtotalToman: input.minSubtotalToman ?? null,
      maxUses: input.maxUses ?? null,
      maxUsesPerCustomer: input.maxUsesPerCustomer ?? null,
      noteFa: input.noteFa ?? null,
      isActive: input.isActive ?? current.isActive,
      updatedAt: new Date(),
    })
    .where(eq(discounts.id, discountId))
    .returning();
  await auditDiscount(db, actorUserId, 'admin_discount_updated', discountId, {
    code: row.code,
    fromCode: current.code,
  });
  return row;
}

export async function setDiscountActive(
  db: Db,
  actorUserId: string,
  discountId: string,
  isActive: boolean,
) {
  const [current] = await db
    .select({ id: discounts.id, isActive: discounts.isActive })
    .from(discounts)
    .where(eq(discounts.id, discountId))
    .limit(1);
  if (!current) throw new DiscountError('not_found', 'کد تخفیف یافت نشد.');
  const [row] = await db
    .update(discounts)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(discounts.id, discountId))
    .returning();
  await auditDiscount(db, actorUserId, isActive ? 'admin_discount_activated' : 'admin_discount_deactivated', discountId, {
    from: current.isActive,
    to: isActive,
  });
  return row;
}

/**
 * Delete only when never redeemed. A used code's history lives on its
 * orders; deleting it must never disturb them — deactivate instead.
 */
export async function deleteDiscount(db: Db, actorUserId: string, discountId: string) {
  const [current] = await db.select().from(discounts).where(eq(discounts.id, discountId)).limit(1);
  if (!current) throw new DiscountError('not_found', 'کد تخفیف یافت نشد.');
  const [orderRow] = await db
    .select({ n: count() })
    .from(orders)
    .where(eq(orders.discountCode, current.code));
  if (current.usedCount > 0 || Number(orderRow?.n ?? 0) > 0) {
    throw new DiscountError(
      'has_redemptions',
      'این کد استفاده شده است و قابل حذف نیست؛ برای توقف استفاده آن را غیرفعال کنید تا تاریخچهٔ سفارش‌ها حفظ شود.',
    );
  }
  await db.delete(discounts).where(eq(discounts.id, discountId));
  await auditDiscount(db, actorUserId, 'admin_discount_deleted', discountId, { code: current.code });
  return current;
}
