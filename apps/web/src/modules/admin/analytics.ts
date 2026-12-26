import { and, count, desc, eq, gte, inArray, notInArray, sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import {
  customers,
  inventory,
  lots,
  orderItems,
  orders,
  products,
  productVariants,
  suppliers,
  users,
} from '@/db/schema';
import { accountLevelForCustomer } from '@/modules/customers/service';

/**
 * CEO dashboard analytics (System 6). All figures are computed from real
 * orders/order items; cancelled/refunded orders never count as sales.
 * Gross profit uses the per-unit purchase cost snapshotted on each order
 * item at allocation time.
 */

export const DASHBOARD_RANGES = ['today', '7d', '30d', '90d', 'all'] as const;
export type DashboardRange = (typeof DASHBOARD_RANGES)[number];

export const DASHBOARD_RANGE_LABELS_FA: Record<DashboardRange, string> = {
  today: 'امروز',
  '7d': '۷ روز اخیر',
  '30d': '۳۰ روز اخیر',
  '90d': '۹۰ روز اخیر',
  all: 'همه زمان‌ها',
};

export function parseDashboardRange(value: string | undefined | null): DashboardRange {
  return (DASHBOARD_RANGES as readonly string[]).includes(value ?? '')
    ? (value as DashboardRange)
    : '30d';
}

/* ------------------------------------------------------- Tehran time utils */
/* Iran has no DST since 2023; Tehran is fixed UTC+03:30. Shifting by the
   offset lets us read Tehran wall-clock components via UTC getters. */

const TEHRAN_OFFSET_MS = 3.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export function tehranDayStart(date: Date = new Date()): Date {
  const wall = new Date(date.getTime() + TEHRAN_OFFSET_MS);
  return new Date(
    Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) - TEHRAN_OFFSET_MS,
  );
}

function tehranHour(date: Date): number {
  return new Date(date.getTime() + TEHRAN_OFFSET_MS).getUTCHours();
}

export function rangeStart(range: DashboardRange, now: Date = new Date()): Date | null {
  switch (range) {
    case 'today':
      return tehranDayStart(now);
    case '7d':
      return new Date(now.getTime() - 7 * DAY_MS);
    case '30d':
      return new Date(now.getTime() - 30 * DAY_MS);
    case '90d':
      return new Date(now.getTime() - 90 * DAY_MS);
    case 'all':
      return null;
  }
}

/* ------------------------------------------------------------ pure helpers */

export type ItemCostRow = { lineTotalToman: number; purchaseCostToman: number | null; qty: number };

export function summarizeItems(items: ItemCostRow[]) {
  let revenueToman = 0;
  let profitToman = 0;
  let itemsKnownCost = 0;
  for (const item of items) {
    revenueToman += item.lineTotalToman;
    if (item.purchaseCostToman != null) {
      profitToman += item.lineTotalToman - item.purchaseCostToman * item.qty;
      itemsKnownCost += 1;
    }
  }
  return { revenueToman, profitToman, itemsKnownCost, itemsTotal: items.length };
}

export type SeriesOrder = { createdAt: Date; totalToman: number };
export type SeriesBucket = { label: string; start: Date; revenueToman: number; orders: number };

/**
 * Bucket orders into a chart-ready series for the selected range:
 * today → Tehran hours, 7d/30d → Tehran days, 90d/all → Tehran weeks.
 * Labels are left to the caller (date formatting); `start` is the bucket's
 * Tehran-aligned bucket start.
 */
export function buildSalesSeries(
  rangeOrders: SeriesOrder[],
  range: DashboardRange,
  now: Date = new Date(),
): SeriesBucket[] {
  if (range === 'today') {
    const dayStart = tehranDayStart(now);
    const buckets: SeriesBucket[] = Array.from({ length: 24 }, (_, h) => ({
      label: String(h),
      start: new Date(dayStart.getTime() + h * 60 * 60 * 1000),
      revenueToman: 0,
      orders: 0,
    }));
    for (const o of rangeOrders) {
      const b = buckets[tehranHour(o.createdAt)];
      if (b) {
        b.revenueToman += o.totalToman;
        b.orders += 1;
      }
    }
    return buckets;
  }

  if (range === '7d' || range === '30d') {
    const days = range === '7d' ? 7 : 30;
    const dayStart = tehranDayStart(now);
    const buckets: SeriesBucket[] = Array.from({ length: days }, (_, i) => ({
      label: '',
      start: new Date(dayStart.getTime() - (days - 1 - i) * DAY_MS),
      revenueToman: 0,
      orders: 0,
    }));
    const indexByStart = new Map(buckets.map((b, i) => [b.start.getTime(), i]));
    for (const o of rangeOrders) {
      const idx = indexByStart.get(tehranDayStart(o.createdAt).getTime());
      if (idx != null) {
        buckets[idx].revenueToman += o.totalToman;
        buckets[idx].orders += 1;
      }
    }
    return buckets;
  }

  // 90d / all → weekly buckets aligned to Tehran day starts.
  const dayStart = tehranDayStart(now);
  let firstStart = new Date(dayStart.getTime() - 12 * 7 * DAY_MS);
  if (range === 'all' && rangeOrders.length > 0) {
    const earliest = rangeOrders.reduce(
      (min, o) => (o.createdAt.getTime() < min.getTime() ? o.createdAt : min),
      rangeOrders[0].createdAt,
    );
    firstStart = tehranDayStart(earliest);
  }
  const weekCount = Math.max(1, Math.floor((dayStart.getTime() - firstStart.getTime()) / (7 * DAY_MS)) + 1);
  const buckets: SeriesBucket[] = Array.from({ length: weekCount }, (_, i) => ({
    label: '',
    start: new Date(firstStart.getTime() + i * 7 * DAY_MS),
    revenueToman: 0,
    orders: 0,
  }));
  for (const o of rangeOrders) {
    const idx = Math.floor((tehranDayStart(o.createdAt).getTime() - firstStart.getTime()) / (7 * DAY_MS));
    if (idx >= 0 && idx < buckets.length) {
      buckets[idx].revenueToman += o.totalToman;
      buckets[idx].orders += 1;
    }
  }
  // Keep the chart readable for very long histories.
  return buckets.length > 52 ? buckets.slice(-52) : buckets;
}

/* ------------------------------------------------------------ DB analytics */

const SALES_EXCLUDED_STATUSES = ['cancelled', 'refunded'];
const PENDING_SUPPLY_OPEN_STATUSES = ['pending_payment', 'supplier_verification', 'confirmed', 'processing'];
export const LOW_STOCK_THRESHOLD = 24;
export const INACTIVE_DAYS = 90;
export const LOYAL_MIN_ORDERS = 3;

export type DashboardAnalytics = {
  range: DashboardRange;
  revenueToman: number;
  ordersCount: number;
  averageOrderToman: number;
  profitToman: number;
  itemsKnownCost: number;
  itemsTotal: number;
  newCustomers: number;
  businessRevenueToman: number;
  businessSharePercent: number | null;
  series: SeriesBucket[];
  byProduct: { productId: string; nameFa: string; sku: string; revenueToman: number; profitToman: number; qty: number }[];
  bySupplier: { supplierId: string; name: string; revenueToman: number; profitToman: number; qty: number }[];
  topProductsByQty: { productId: string; nameFa: string; sku: string; qty: number; revenueToman: number }[];
  topVariants: { variantId: string; nameFa: string; qty: number }[];
  loyalCustomers: { customerId: string; label: string; phone: string; ordersCount: number; spendToman: number }[];
  loyalCount: number;
  inactiveCustomers: { customerId: string; label: string; phone: string; lastOrderAt: Date; ordersCount: number }[];
  inactiveCount: number;
  pendingSupplyCount: number;
  pendingSupplyRecent: { id: string; code: string; status: string; totalToman: number; createdAt: Date; customerLabel: string }[];
  lowStock: { productId: string; nameFa: string; sku: string; qty: number }[];
};

export async function getDashboardAnalytics(
  db: Db,
  range: DashboardRange,
  now: Date = new Date(),
): Promise<DashboardAnalytics> {
  const start = rangeStart(range, now);
  const salesWhere = start
    ? and(gte(orders.createdAt, start), notInArray(orders.status, SALES_EXCLUDED_STATUSES))
    : notInArray(orders.status, SALES_EXCLUDED_STATUSES);

  const [rangeOrders, allTimeOrders, customerRows, productRows, variantRows, supplierRows, invRows, pendingCountRow, pendingRecent] =
    await Promise.all([
      db
        .select({
          id: orders.id,
          customerId: orders.customerId,
          status: orders.status,
          totalToman: orders.totalToman,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .where(salesWhere),
      db
        .select({ customerId: orders.customerId, totalToman: orders.totalToman, createdAt: orders.createdAt })
        .from(orders)
        .where(notInArray(orders.status, SALES_EXCLUDED_STATUSES)),
      db
        .select({ customer: customers, user: users })
        .from(customers)
        .innerJoin(users, eq(customers.userId, users.id)),
      db.select().from(products),
      db.select().from(productVariants),
      db.select().from(suppliers),
      db
        .select({
          productId: inventory.productId,
          lotId: inventory.lotId,
          source: inventory.source,
          availableQty: sql<number>`(${inventory.onHandQty} - ${inventory.reservedQty})`,
          qcStatus: lots.qcStatus,
        })
        .from(inventory)
        .leftJoin(lots, eq(inventory.lotId, lots.id)),
      db
        .select({ n: count() })
        .from(orders)
        .where(and(eq(orders.hasSupplierItems, true), inArray(orders.status, PENDING_SUPPLY_OPEN_STATUSES))),
      db
        .select({
          id: orders.id,
          status: orders.status,
          totalToman: orders.totalToman,
          createdAt: orders.createdAt,
          customerId: orders.customerId,
        })
        .from(orders)
        .where(and(eq(orders.hasSupplierItems, true), inArray(orders.status, PENDING_SUPPLY_OPEN_STATUSES)))
        .orderBy(desc(orders.createdAt))
        .limit(6),
    ]);

  const rangeOrderIds = rangeOrders.map((o) => o.id);
  const rangeItems =
    rangeOrderIds.length > 0
      ? await db
          .select({
            productId: orderItems.productId,
            variantId: orderItems.variantId,
            qty: orderItems.qty,
            lineTotalToman: orderItems.lineTotalToman,
            purchaseCostToman: orderItems.purchaseCostToman,
            supplierId: orderItems.supplierId,
          })
          .from(orderItems)
          .where(inArray(orderItems.orderId, rangeOrderIds))
      : [];

  const productById = new Map(productRows.map((p) => [p.id, p]));
  const variantById = new Map(variantRows.map((v) => [v.id, v]));
  const supplierById = new Map(supplierRows.map((s) => [s.id, s]));
  const customerById = new Map(customerRows.map(({ customer, user }) => [customer.id, { customer, user }]));
  const customerLabel = (customerId: string) => {
    const row = customerById.get(customerId);
    if (!row) return '—';
    return row.customer.businessName?.trim() || row.user.name || '—';
  };

  const revenueToman = rangeOrders.reduce((sum, o) => sum + o.totalToman, 0);
  const summary = summarizeItems(rangeItems);

  // Business (level 2/3) vs retail (level 1) revenue share.
  let businessRevenueToman = 0;
  for (const o of rangeOrders) {
    const row = customerById.get(o.customerId);
    if (row && accountLevelForCustomer(row.customer).level >= 2) businessRevenueToman += o.totalToman;
  }

  const byProductMap = new Map<string, DashboardAnalytics['byProduct'][number]>();
  const bySupplierMap = new Map<string, DashboardAnalytics['bySupplier'][number]>();
  const topQtyMap = new Map<string, { qty: number; revenueToman: number }>();
  const topVariantMap = new Map<string, number>();
  for (const item of rangeItems) {
    const product = productById.get(item.productId);
    const agg =
      byProductMap.get(item.productId) ??
      {
        productId: item.productId,
        nameFa: product?.nameFa ?? '—',
        sku: product?.sku ?? '—',
        revenueToman: 0,
        profitToman: 0,
        qty: 0,
      };
    agg.revenueToman += item.lineTotalToman;
    agg.qty += item.qty;
    if (item.purchaseCostToman != null) agg.profitToman += item.lineTotalToman - item.purchaseCostToman * item.qty;
    byProductMap.set(item.productId, agg);

    const tq = topQtyMap.get(item.productId) ?? { qty: 0, revenueToman: 0 };
    tq.qty += item.qty;
    tq.revenueToman += item.lineTotalToman;
    topQtyMap.set(item.productId, tq);

    if (item.variantId) topVariantMap.set(item.variantId, (topVariantMap.get(item.variantId) ?? 0) + item.qty);

    if (item.supplierId && item.purchaseCostToman != null) {
      const sAgg =
        bySupplierMap.get(item.supplierId) ??
        { supplierId: item.supplierId, name: supplierById.get(item.supplierId)?.name ?? '—', revenueToman: 0, profitToman: 0, qty: 0 };
      sAgg.revenueToman += item.lineTotalToman;
      sAgg.profitToman += item.lineTotalToman - item.purchaseCostToman * item.qty;
      sAgg.qty += item.qty;
      bySupplierMap.set(item.supplierId, sAgg);
    }
  }

  // Loyal / inactive from all-time order history.
  const perCustomer = new Map<string, { ordersCount: number; spendToman: number; lastOrderAt: Date }>();
  for (const o of allTimeOrders) {
    const agg = perCustomer.get(o.customerId) ?? { ordersCount: 0, spendToman: 0, lastOrderAt: o.createdAt };
    agg.ordersCount += 1;
    agg.spendToman += o.totalToman;
    if (o.createdAt.getTime() > agg.lastOrderAt.getTime()) agg.lastOrderAt = o.createdAt;
    perCustomer.set(o.customerId, agg);
  }
  const loyalCustomers = [...perCustomer.entries()]
    .filter(([, agg]) => agg.ordersCount >= LOYAL_MIN_ORDERS)
    .sort((a, b) => b[1].spendToman - a[1].spendToman)
    .slice(0, 5)
    .map(([customerId, agg]) => ({
      customerId,
      label: customerLabel(customerId),
      phone: customerById.get(customerId)?.user.phone ?? '—',
      ordersCount: agg.ordersCount,
      spendToman: agg.spendToman,
    }));
  const loyalCount = [...perCustomer.values()].filter((a) => a.ordersCount >= LOYAL_MIN_ORDERS).length;

  const inactiveCutoff = now.getTime() - INACTIVE_DAYS * DAY_MS;
  const inactiveAll = [...perCustomer.entries()]
    .filter(([, agg]) => agg.lastOrderAt.getTime() < inactiveCutoff)
    .sort((a, b) => a[1].lastOrderAt.getTime() - b[1].lastOrderAt.getTime());
  const inactiveCustomers = inactiveAll.slice(0, 10).map(([customerId, agg]) => ({
    customerId,
    label: customerLabel(customerId),
    phone: customerById.get(customerId)?.user.phone ?? '—',
    lastOrderAt: agg.lastOrderAt,
    ordersCount: agg.ordersCount,
  }));

  // Low physical warehouse stock (QC-gated, mirrors allocation rules).
  const physicalByProduct = new Map<string, number>();
  for (const row of invRows) {
    if (row.source !== 'physical' && row.source !== 'consignment') continue;
    if (row.lotId && row.qcStatus !== 'passed') continue;
    physicalByProduct.set(row.productId, (physicalByProduct.get(row.productId) ?? 0) + row.availableQty);
  }
  const lowStock = [...physicalByProduct.entries()]
    .filter(([id, qty]) => qty > 0 && qty <= LOW_STOCK_THRESHOLD && productById.get(id)?.status === 'active')
    .sort((a, b) => a[1] - b[1])
    .slice(0, 10)
    .map(([productId, qty]) => ({
      productId,
      nameFa: productById.get(productId)?.nameFa ?? '—',
      sku: productById.get(productId)?.sku ?? '—',
      qty,
    }));

  const newCustomers = start
    ? customerRows.filter(({ customer }) => customer.createdAt.getTime() >= start.getTime()).length
    : customerRows.length;

  return {
    range,
    revenueToman,
    ordersCount: rangeOrders.length,
    averageOrderToman: rangeOrders.length > 0 ? Math.round(revenueToman / rangeOrders.length) : 0,
    profitToman: summary.profitToman,
    itemsKnownCost: summary.itemsKnownCost,
    itemsTotal: summary.itemsTotal,
    newCustomers,
    businessRevenueToman,
    businessSharePercent: revenueToman > 0 ? Math.round((businessRevenueToman / revenueToman) * 100) : null,
    series: buildSalesSeries(rangeOrders, range, now),
    byProduct: [...byProductMap.values()].sort((a, b) => b.revenueToman - a.revenueToman).slice(0, 10),
    bySupplier: [...bySupplierMap.values()].sort((a, b) => b.profitToman - a.profitToman),
    topProductsByQty: [...topQtyMap.entries()]
      .sort((a, b) => b[1].qty - a[1].qty)
      .slice(0, 8)
      .map(([productId, agg]) => ({
        productId,
        nameFa: productById.get(productId)?.nameFa ?? '—',
        sku: productById.get(productId)?.sku ?? '—',
        qty: agg.qty,
        revenueToman: agg.revenueToman,
      })),
    topVariants: [...topVariantMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([variantId, qty]) => ({ variantId, nameFa: variantById.get(variantId)?.nameFa ?? '—', qty })),
    loyalCustomers,
    loyalCount,
    inactiveCustomers,
    inactiveCount: inactiveAll.length,
    pendingSupplyCount: pendingCountRow[0]?.n ?? 0,
    pendingSupplyRecent: pendingRecent.map((o) => ({
      id: o.id,
      code: o.id.slice(0, 8),
      status: o.status,
      totalToman: o.totalToman,
      createdAt: o.createdAt,
      customerLabel: customerLabel(o.customerId),
    })),
    lowStock,
  };
}
