import { createHash } from 'node:crypto';
import { and, asc, count, desc, eq, gte, inArray, notInArray, sql } from 'drizzle-orm';
import type { Db } from '@/db/client';
import {
  auditLogs,
  cartItems,
  customers,
  discounts,
  inventory,
  idempotencyKeys,
  inventoryMovements,
  lots,
  orderItems,
  orders,
  payments,
  products,
  supplierOffers,
} from '@/db/schema';
import type { SellingUnit } from '@/modules/catalog/types';
import { getAvailabilityMap } from '@/modules/inventory/service';
import { resolvePriceDetail, type Audience } from '@/modules/pricing/service';
import { formatNumber } from '@/lib/format';
import { effectiveOrderStep, qtySatisfiesStep } from '@/lib/pricing-core';

export class OrderError extends Error {
  constructor(public code: string, message: string) {
    super(message);
  }
}

export type CustomerDebt = {
  /** Open (unpaid/pending) order totals minus recorded paid payments. */
  debtToman: number;
  paidToman: number;
  creditLimitToman: number | null;
  monthlyQuotaToman: number | null;
  /** Non-cancelled order totals since the start of the current Tehran month. */
  monthSpentToman: number;
};

/** Start of the current Asia/Tehran calendar month (UTC+03:30, no DST since 2022). */
export function tehranMonthStart(now: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return new Date(Date.UTC(get('year'), get('month') - 1, 1) - 3.5 * 60 * 60 * 1000);
}

/**
 * Credit snapshot for a customer (System 3, level-3 terms). Debt counts
 * open orders (unpaid/pending, not cancelled/refunded) minus payments
 * recorded as paid. Credit/quota fields are NULL = not configured =
 * unlimited — enforcement applies only when an admin set them.
 */
export async function getCustomerDebt(db: Db, customerId: string): Promise<CustomerDebt> {
  const [customer] = await db
    .select({ creditLimitToman: customers.creditLimitToman, monthlyQuotaToman: customers.monthlyQuotaToman })
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);

  const notClosed = sql`${orders.status} not in ('cancelled', 'refunded')`;
  const openOrders = await db
    .select({ id: orders.id, totalToman: orders.totalToman })
    .from(orders)
    .where(and(
      eq(orders.customerId, customerId),
      notClosed,
      sql`${orders.paymentStatus} in ('unpaid', 'pending')`,
    ));
  const openIds = openOrders.map((o) => o.id);
  let paidToman = 0;
  if (openIds.length > 0) {
    const paidRows = await db
      .select({ amountToman: payments.amountToman })
      .from(payments)
      .where(and(inArray(payments.orderId, openIds), eq(payments.status, 'paid')));
    paidToman = paidRows.reduce((sum, r) => sum + r.amountToman, 0);
  }
  const grossToman = openOrders.reduce((sum, o) => sum + o.totalToman, 0);

  const monthRows = await db
    .select({ totalToman: orders.totalToman })
    .from(orders)
    .where(and(
      eq(orders.customerId, customerId),
      notClosed,
      gte(orders.createdAt, tehranMonthStart()),
    ));
  const monthSpentToman = monthRows.reduce((sum, o) => sum + o.totalToman, 0);

  return {
    debtToman: Math.max(0, grossToman - paidToman),
    paidToman,
    creditLimitToman: customer?.creditLimitToman ?? null,
    monthlyQuotaToman: customer?.monthlyQuotaToman ?? null,
    monthSpentToman,
  };
}

export type AddressSnapshot = {
  title?: string | null;
  province: string;
  city: string;
  postalCode?: string | null;
  line: string;
  phone?: string | null;
};

/**
 * Redeem a discount code INSIDE the order transaction.
 * The discounts row is locked (SELECT … FOR UPDATE), so concurrent
 * checkouts redeeming the same code serialize: the global cap and the
 * per-customer cap (counted from committed orders) cannot be overshot.
 * Idempotent order replays never reach this code (claim returns the
 * original order), so usage is counted exactly once per order.
 * Returns the server-computed discount (never above the subtotal).
 */
async function redeemDiscountCode(
  tx: Db,
  args: {
    code?: string;
    audience: Audience;
    customerId: string;
    subtotalToman: number;
  },
): Promise<{ discountToman: number; code: string | null }> {
  const code = args.code?.trim().toUpperCase();
  if (!code) return { discountToman: 0, code: null };

  const [row] = await tx
    .select()
    .from(discounts)
    .where(eq(discounts.code, code))
    .limit(1)
    .for('update');
  if (!row || !row.isActive) throw new OrderError('invalid_discount', 'کد تخفیف معتبر نیست.');
  const now = new Date();
  if (row.activeFrom && row.activeFrom > now) {
    throw new OrderError('invalid_discount', 'کد تخفیف هنوز فعال نشده است.');
  }
  if (row.activeUntil && row.activeUntil < now) {
    throw new OrderError('invalid_discount', 'کد تخفیف منقضی شده است.');
  }
  if (row.audience && row.audience !== args.audience) {
    throw new OrderError('invalid_discount', 'کد تخفیف برای این نوع حساب معتبر نیست.');
  }
  if (row.minSubtotalToman != null && args.subtotalToman < row.minSubtotalToman) {
    throw new OrderError(
      'discount_min_subtotal',
      `حداقل مبلغ سفارش برای استفاده از این کد ${formatNumber(row.minSubtotalToman)} تومان است.`,
    );
  }
  if (row.maxUses != null && row.usedCount >= row.maxUses) {
    throw new OrderError('discount_exhausted', 'سقف استفاده از این کد تکمیل شده است.');
  }
  if (row.maxUsesPerCustomer != null) {
    const [c] = await tx
      .select({ n: count() })
      .from(orders)
      .where(
        and(
          eq(orders.customerId, args.customerId),
          eq(orders.discountCode, code),
          notInArray(orders.status, ['cancelled', 'refunded']),
        ),
      );
    if (Number(c?.n ?? 0) >= row.maxUsesPerCustomer) {
      throw new OrderError(
        'discount_per_customer_limit',
        'از سقف استفادهٔ مجاز این کد برای حساب شما استفاده شده است.',
      );
    }
  }

  const discountToman =
    row.kind === 'fixed'
      ? Math.min(row.amountToman ?? 0, args.subtotalToman)
      : Math.min(Math.floor((args.subtotalToman * row.percent) / 100), args.subtotalToman);

  await tx
    .update(discounts)
    .set({ usedCount: sql`${discounts.usedCount} + 1`, updatedAt: new Date() })
    .where(eq(discounts.id, row.id));

  return { discountToman, code };
}

type Allocation = {
  allocatedQty: number;
  firstLotId: string | null;
  supplierId: string | null; // supplier with the largest allocated share (profit attribution)
  weightedUnitCostToman: number | null;
  movements: { inventoryId: string; lotId: string | null; qty: number; balanceAfter: number }[];
};

/**
 * Allocate physical stock FIFO from QC-passed lots inside the transaction.
 * Uses a guarded UPDATE (available >= take) so concurrent orders cannot
 * oversell the same units.
 */
async function allocatePhysical(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  tx: any,
  productId: string,
  qtyNeeded: number,
): Promise<Allocation> {
  const rows = await tx
    .select({
      inv: inventory,
      lotReceivedAt: lots.receivedAt,
      lotCost: lots.purchaseUnitCostToman,
      lotSupplierId: lots.supplierId,
      qcStatus: lots.qcStatus,
    })
    .from(inventory)
    .leftJoin(lots, eq(inventory.lotId, lots.id))
    .where(
      and(
        eq(inventory.productId, productId),
        inArray(inventory.source, ['physical', 'consignment']),
      ),
    )
    .orderBy(asc(lots.receivedAt));

  let remaining = qtyNeeded;
  let allocated = 0;
  let costAcc = 0;
  let firstLotId: string | null = null;
  const supplierQty = new Map<string, number>();
  const movements: Allocation['movements'] = [];

  for (const row of rows) {
    if (remaining <= 0) break;
    const inv = row.inv as typeof inventory.$inferSelect;
    // QC gate: stock linked to a lot counts only after QC pass.
    if (inv.lotId && row.qcStatus !== 'passed') continue;
    const available = inv.onHandQty - inv.reservedQty;
    if (available <= 0) continue;
    const take = Math.min(remaining, available);
    const updated = await tx
      .update(inventory)
      .set({ reservedQty: sql`${inventory.reservedQty} + ${take}`, updatedAt: new Date() })
      .where(and(eq(inventory.id, inv.id), gte(sql`${inventory.onHandQty} - ${inventory.reservedQty}`, take)))
      .returning();
    if (!updated || updated.length === 0) {
      throw new OrderError('insufficient_stock', 'موجودی کافی در انبار نیست؛ سفارش ثبت نشد.');
    }
    allocated += take;
    remaining -= take;
    if (!firstLotId && inv.lotId) firstLotId = inv.lotId;
    if (row.lotSupplierId) {
      supplierQty.set(row.lotSupplierId, (supplierQty.get(row.lotSupplierId) ?? 0) + take);
    }
    costAcc += take * (row.lotCost ?? 0);
    movements.push({
      inventoryId: inv.id,
      lotId: inv.lotId,
      qty: take,
      balanceAfter: inv.onHandQty - (inv.reservedQty + take),
    });
  }

  let supplierId: string | null = null;
  let supplierBest = 0;
  for (const [sid, q] of supplierQty) {
    if (q > supplierBest) { supplierBest = q; supplierId = sid; }
  }
  return {
    allocatedQty: allocated,
    firstLotId,
    supplierId,
    weightedUnitCostToman: allocated > 0 && costAcc > 0 ? Math.round(costAcc / allocated) : null,
    movements,
  };
}

/* ------------------------------------------------------- idempotency */

export const ORDER_CREATE_OPERATION = 'order.create';

/** A 'processing' claim older than this is treated as abandoned and reclaimable. */
const IDEMPOTENCY_STALE_MS = 120_000;
/** How long a duplicate submission waits for the in-flight original to finish. */
const IDEMPOTENCY_POLL_ATTEMPTS = 20;
const IDEMPOTENCY_POLL_MS = 200;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fingerprint of an order-creation request. Cart CONTENTS are deliberately
 * excluded: after a successful order the cart is cleared, so a sequential
 * retry must still match the original fingerprint to recover the result.
 * The cart identity + commercial terms (shipping, discount, address, note)
 * are included, so reusing a key for a genuinely different checkout is
 * detected as a conflict.
 */
export function orderRequestHash(args: {
  customerId: string;
  cartId: string;
  shippingMethodId: string;
  shippingToman: number;
  discountCode?: string;
  customerNote?: string;
  address: AddressSnapshot;
}): string {
  const payload = JSON.stringify({
    customerId: args.customerId,
    cartId: args.cartId,
    shippingMethodId: args.shippingMethodId,
    shippingToman: args.shippingToman,
    discountCode: args.discountCode?.toUpperCase() ?? null,
    customerNote: args.customerNote ?? null,
    address: args.address,
  });
  return createHash('sha256').update(payload).digest('hex');
}

type ClaimResult =
  | { kind: 'owner'; claimId: string }
  | { kind: 'completed'; resourceId: string };

/**
 * Claim an idempotency key at the DB level (unique actor+operation+key).
 * Exactly one concurrent caller becomes the owner; duplicates either
 * recover the completed result, reclaim an abandoned/failed claim, or —
 * while the original is still in flight — wait briefly for it to finish.
 */
export async function claimIdempotencyKey(
  db: Db,
  args: { userId: string; operation: string; key: string; requestHash: string },
): Promise<ClaimResult> {
  for (let cycle = 0; cycle < 3; cycle++) {
    const inserted = await db
      .insert(idempotencyKeys)
      .values({
        actorUserId: args.userId,
        operation: args.operation,
        idempotencyKey: args.key,
        requestHash: args.requestHash,
        status: 'processing',
      })
      .onConflictDoNothing()
      .returning({ id: idempotencyKeys.id });
    if (inserted.length > 0) return { kind: 'owner', claimId: inserted[0].id };

    for (let attempt = 0; attempt < IDEMPOTENCY_POLL_ATTEMPTS; attempt++) {
      const [row] = await db
        .select()
        .from(idempotencyKeys)
        .where(
          and(
            eq(idempotencyKeys.actorUserId, args.userId),
            eq(idempotencyKeys.operation, args.operation),
            eq(idempotencyKeys.idempotencyKey, args.key),
          ),
        )
        .limit(1);
      if (!row) break; // vanished (e.g. cascade delete) — retry the insert cycle
      if (row.requestHash !== args.requestHash) {
        throw new OrderError(
          'idempotency_conflict',
          'این کلید ثبت سفارش قبلاً برای درخواستی متفاوت استفاده شده است. صفحه را تازه‌سازی کنید.',
        );
      }
      if (row.status === 'completed' && row.resourceId) {
        return { kind: 'completed', resourceId: row.resourceId };
      }
      const ageMs = Date.now() - new Date(row.updatedAt).getTime();
      if (row.status === 'failed' || ageMs > IDEMPOTENCY_STALE_MS) {
        const [reclaimed] = await db
          .update(idempotencyKeys)
          .set({ status: 'processing', resourceId: null, updatedAt: new Date() })
          .where(
            and(
              eq(idempotencyKeys.id, row.id),
              eq(idempotencyKeys.status, row.status),
              eq(idempotencyKeys.updatedAt, row.updatedAt),
            ),
          )
          .returning({ id: idempotencyKeys.id });
        if (reclaimed) return { kind: 'owner', claimId: reclaimed.id };
        // Lost the reclaim race — loop and observe the new owner.
      }
      if (attempt < IDEMPOTENCY_POLL_ATTEMPTS - 1) await sleep(IDEMPOTENCY_POLL_MS);
    }
  }
  throw new OrderError(
    'order_processing',
    'سفارش شما در حال ثبت است. پس از چند ثانیه، نتیجه را در بخش سفارش‌های من بررسی کنید.',
  );
}

/**
 * Create an order from a cart — fully server-priced, transactional.
 * Physical items allocate QC-passed lots; supplier/made-to-order items go
 * to supplier verification (never silently confirmed).
 */
export async function createOrderFromCart(
  db: Db,
  args: {
    customerId: string;
    userId: string;
    cartId: string;
    audience: Audience;
    address: AddressSnapshot;
    shippingMethodId: string;
    shippingToman: number;
    discountCode?: string;
    customerNote?: string;
    /**
     * Client-generated idempotency key (one per checkout form session).
     * When present, duplicate submissions (double-click, retry, reconnect)
     * recover the originally created order instead of creating a second one.
     */
    idempotencyKey?: string;
  },
): Promise<string> {

  if (!args.idempotencyKey) {
    return executeCreateOrder(db, args);
  }

  const requestHash = orderRequestHash(args);
  const claim = await claimIdempotencyKey(db, {
    userId: args.userId,
    operation: ORDER_CREATE_OPERATION,
    key: args.idempotencyKey,
    requestHash,
  });
  if (claim.kind === 'completed') return claim.resourceId;
  try {
    const orderId = await executeCreateOrder(db, args);
    await db
      .update(idempotencyKeys)
      .set({ status: 'completed', resourceId: orderId, updatedAt: new Date() })
      .where(eq(idempotencyKeys.id, claim.claimId));
    return orderId;
  } catch (err) {
    // Release the claim so the client can safely retry with the same key.
    await db
      .update(idempotencyKeys)
      .set({ status: 'failed', updatedAt: new Date() })
      .where(eq(idempotencyKeys.id, claim.claimId))
      .catch(() => undefined);
    throw err;
  }
}

/** The original transactional order creation (unchanged pricing/stock logic). */
async function executeCreateOrder(
  db: Db,
  args: {
    customerId: string;
    userId: string;
    cartId: string;
    audience: Audience;
    address: AddressSnapshot;
    shippingMethodId: string;
    shippingToman: number;
    discountCode?: string;
    customerNote?: string;
  },
): Promise<string> {

    return db.transaction(async (tx) => {
      const t = tx as unknown as Db;
      const items = await t
        .select({ item: cartItems, product: products })
        .from(cartItems)
        .innerJoin(products, eq(cartItems.productId, products.id))
        .where(eq(cartItems.cartId, args.cartId));

      if (items.length === 0) throw new OrderError('empty_cart', 'سبد خرید خالی است.');

      const availability = await getAvailabilityMap(t, items.map((i) => i.product.id));

      let subtotal = 0;
      let hasSupplierItems = false;
      const prepared: {
        productId: string;
        variantId: string | null;
        sku: string;
        nameFa: string;
        unit: SellingUnit;
        qty: number;
        unitPrice: number;
        tierMinQty: number | null;
        supplySource: string;
        verificationStatus: string;
        lotId: string | null;
        purchaseCostToman: number | null;
        supplierId: string | null;
        allocationMovements: Allocation['movements'];
      }[] = [];

      for (const { item, product } of items) {
        if (product.status !== 'active') throw new OrderError('product_unavailable', `کالای ${product.sku} در دسترس نیست.`);
        const unit = item.unit as SellingUnit;
        const allowed = (product.sellingUnits as SellingUnit[]) ?? [];
        if (!allowed.includes(unit)) throw new OrderError('invalid_unit', `واحد فروش ${product.sku} نامعتبر است.`);
        if (item.qty < product.moq) throw new OrderError('below_moq', `تعداد سفارش ${product.sku} کمتر از حداقل است.`);
        const step = effectiveOrderStep(product.orderStep, unit);
        if (!qtySatisfiesStep(item.qty, step)) {
          throw new OrderError('invalid_step', `تعداد سفارش ${product.sku} باید مضرب ${formatNumber(step)} باشد.`);
        }

        const resolved = await resolvePriceDetail(t, {
          productId: product.id,
          audience: args.audience,
          unit,
          qty: item.qty,
          customerId: args.customerId,
          wholesaleEnabled: product.wholesaleEnabled,
        });
        if (resolved == null) throw new OrderError('unpriced', `برای ${product.sku} قیمت این واحد/تعداد ثبت نشده است.`);
        const unitPrice = resolved.unitPriceToman;

        const avail = availability.get(product.id);
        const status = avail?.status ?? 'unavailable';
        let supplySource = 'physical';
        let verificationStatus = 'not_required';
        let lotId: string | null = null;
        let purchaseCostToman: number | null = null;
        let supplierId: string | null = null;
        let allocationMovements: Allocation['movements'] = [];

        const isBaseUnit = unit === 'meter' || unit === 'piece';
        if ((status === 'available' || status === 'limited') && isBaseUnit) {
          const alloc = await allocatePhysical(tx, product.id, item.qty);
          if (alloc.allocatedQty < item.qty) {
            throw new OrderError('insufficient_stock', `موجودی انبار برای ${product.sku} کافی نیست.`);
          }
          supplySource = 'physical';
          lotId = alloc.firstLotId;
          supplierId = alloc.supplierId;
          purchaseCostToman = alloc.weightedUnitCostToman;
          allocationMovements = alloc.movements;
        } else if (status === 'supplier_confirmation') {
          supplySource = 'supplier';
          verificationStatus = 'pending';
          hasSupplierItems = true;
          const [offer] = await t
            .select()
            .from(supplierOffers)
            .where(and(eq(supplierOffers.productId, product.id), eq(supplierOffers.source, 'supplier')))
            .limit(1);
          purchaseCostToman = offer?.purchasePriceToman ?? null;
          supplierId = offer?.supplierId ?? null;
        } else if (status === 'made_to_order') {
          supplySource = 'made_to_order';
          verificationStatus = 'pending';
          hasSupplierItems = true;
          const [offer] = await t
            .select()
            .from(supplierOffers)
            .where(eq(supplierOffers.productId, product.id))
            .limit(1);
          purchaseCostToman = offer?.purchasePriceToman ?? null;
          supplierId = offer?.supplierId ?? null;
        } else if (status === 'available' || status === 'limited') {
          // Non-base unit (roll/sample) against physical stock: needs manual
          // allocation at fulfilment — routed to verification.
          supplySource = 'physical';
          verificationStatus = 'pending';
          hasSupplierItems = true;
        } else {
          throw new OrderError('product_unavailable', `کالای ${product.sku} در حال حاضر قابل سفارش نیست.`);
        }

        subtotal += unitPrice * item.qty;
        prepared.push({
          productId: product.id,
          variantId: item.variantId,
          sku: product.sku + (item.variantId ? '' : ''),
          nameFa: product.nameFa,
          unit,
          qty: item.qty,
          unitPrice,
          tierMinQty: resolved.tierMinQty,
          supplySource,
          verificationStatus,
          lotId,
          purchaseCostToman,
          supplierId,
          allocationMovements,
        });
      }

      const redemption = await redeemDiscountCode(t, {
        code: args.discountCode,
        audience: args.audience,
        customerId: args.customerId,
        subtotalToman: subtotal,
      });
      const discountToman = redemption.discountToman;
      const total = subtotal - discountToman + args.shippingToman;

      // Level-3 credit terms (admin-configured; NULL = unlimited). Throwing
      // here rolls back the whole transaction, including stock allocation.
      const debtInfo = await getCustomerDebt(t, args.customerId);
      if (debtInfo.creditLimitToman != null && debtInfo.debtToman + total > debtInfo.creditLimitToman) {
        throw new OrderError('credit_limit', 'سقف اعتبار شما برای ثبت این سفارش کافی نیست.');
      }
      if (debtInfo.monthlyQuotaToman != null && debtInfo.monthSpentToman + total > debtInfo.monthlyQuotaToman) {
        throw new OrderError('quota_exceeded', 'سهمیه خرید ماهانه شما برای ثبت این سفارش کافی نیست.');
      }

      const orderStatus = hasSupplierItems ? 'supplier_verification' : 'pending_payment';

      const [order] = await t
        .insert(orders)
        .values({
          customerId: args.customerId,
          userId: args.userId,
          status: orderStatus,
          hasSupplierItems,
          subtotalToman: subtotal,
          discountToman,
          discountCode: redemption.code,
          shippingToman: args.shippingToman,
          totalToman: total,
          paymentStatus: 'unpaid',
          shippingMethod: args.shippingMethodId,
          addressSnapshot: args.address,
          customerNote: args.customerNote ?? null,
        })
        .returning();

      for (const p of prepared) {
        await t.insert(orderItems).values({
          orderId: order.id,
          productId: p.productId,
          variantId: p.variantId,
          lotId: p.lotId,
          skuSnapshot: p.sku,
          nameFaSnapshot: p.nameFa,
          unit: p.unit,
          qty: p.qty,
          unitPriceToman: p.unitPrice,
          tierMinQty: p.tierMinQty,
          lineTotalToman: p.unitPrice * p.qty,
          purchaseCostToman: p.purchaseCostToman,
          supplierId: p.supplierId,
          supplySource: p.supplySource,
          verificationStatus: p.verificationStatus,
        });
        for (const mv of p.allocationMovements) {
          await t.insert(inventoryMovements).values({
            inventoryId: mv.inventoryId,
            productId: p.productId,
            lotId: mv.lotId,
            type: 'reserve',
            qtyDelta: -mv.qty,
            balanceAfter: mv.balanceAfter,
            referenceType: 'order',
            referenceId: order.id,
            note: 'رزرو برای سفارش مشتری',
            createdBy: args.userId,
          });
        }
      }

      // Payment: provider-independent slot — stays disabled until a real
      // gateway adapter is configured AND tested (never fake success).
      await t.insert(payments).values({
        orderId: order.id,
        provider: process.env.PAYMENT_PROVIDER?.trim() || 'disabled',
        amountToman: total,
        status: 'disabled',
      });

      await t.delete(cartItems).where(eq(cartItems.cartId, args.cartId));

      await t.insert(auditLogs).values({
        actorUserId: args.userId,
        action: 'order_created',
        entityType: 'order',
        entityId: order.id,
        meta: { totalToman: total, hasSupplierItems, items: prepared.length },
      });

      return order.id;
    });
}

export async function listCustomerOrders(db: Db, customerId: string) {
  return db
    .select()
    .from(orders)
    .where(eq(orders.customerId, customerId))
    .orderBy(desc(orders.createdAt));
}

export async function getOrderForCustomer(db: Db, orderId: string, customerId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.customerId, customerId)))
    .limit(1);
  if (!order) return null;
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.createdAt));
  const paymentRows = await db.select().from(payments).where(eq(payments.orderId, orderId));
  return { order, items, payments: paymentRows };
}
