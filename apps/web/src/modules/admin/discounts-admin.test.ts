// @vitest-environment node
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { eq } from 'drizzle-orm';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Db } from '@/db/client';
import {
  auditLogs,
  cartItems,
  carts,
  categories,
  customers,
  discounts,
  inventory,
  lots,
  orders,
  priceTiers,
  products,
  users,
} from '@/db/schema';
import * as schema from '@/db/schema';
import { createOrderFromCart, type AddressSnapshot } from '@/modules/orders/service';
import {
  createDiscount,
  deleteDiscount,
  getAdminDiscountDetail,
  setDiscountActive,
} from './service';

const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), '../../../drizzle');

let db: Db;
let client: PGlite;

const address: AddressSnapshot = {
  province: 'تهران',
  city: 'تهران',
  line: 'خیابان ولیعصر، پلاک ۱۲',
  postalCode: '1234567890',
  phone: '09120000000',
};

let actorId: string;
let productId: string;

type Cust = { userId: string; customerId: string; cartId: string };

async function makeCustomer(phone: string): Promise<Cust> {
  const userId = randomUUID();
  const customerId = randomUUID();
  const cartId = randomUUID();
  await db.insert(users).values({ id: userId, phone, name: 'مشتری تست', passwordHash: 'x', role: 'customer' });
  await db.insert(customers).values({ id: customerId, userId, type: 'retail', city: 'تهران' });
  await db.insert(carts).values({ id: cartId, userId, customerId });
  return { userId, customerId, cartId };
}

async function refill(cartId: string, qty: number) {
  await db.delete(cartItems).where(eq(cartItems.cartId, cartId));
  await db.insert(cartItems).values({ cartId, productId, unit: 'piece', qty, variantId: null });
}

function orderArgs(c: Cust, extra: { discountCode?: string; idempotencyKey?: string; audience?: 'retail' | 'wholesale'; cartId?: string } = {}) {
  return {
    customerId: c.customerId,
    userId: c.userId,
    cartId: extra.cartId ?? c.cartId,
    audience: extra.audience ?? ('retail' as const),
    address,
    shippingMethodId: 'post',
    shippingToman: 45_000,
    discountCode: extra.discountCode,
    idempotencyKey: extra.idempotencyKey ?? randomUUID(),
  };
}

async function discountRow(code: string) {
  const [r] = await db.select().from(discounts).where(eq(discounts.code, code.toUpperCase()));
  return r;
}

beforeAll(async () => {
  client = new PGlite();
  db = drizzlePglite(client, { schema }) as unknown as Db;
  await migrate(db as never, { migrationsFolder });

  actorId = randomUUID();
  const categoryId = randomUUID();
  productId = randomUUID();
  const lotId = randomUUID();

  await db.insert(users).values({
    id: actorId,
    phone: '09127777777',
    name: 'مدیر تست',
    passwordHash: 'x',
    role: 'admin',
  });
  await db.insert(categories).values({ id: categoryId, slug: 'disc-test', nameFa: 'دسته تست' });
  await db.insert(products).values({
    id: productId,
    sku: 'DISC-1',
    slug: 'disc-test-product',
    nameFa: 'کالای تست تخفیف',
    categoryId,
    moq: 1,
    sellingUnits: ['piece'],
    orderStep: 1,
    wholesaleEnabled: true,
    status: 'active',
  });
  await db.insert(priceTiers).values([
    { productId, audience: 'retail', unit: 'piece', minQty: 1, priceToman: 100_000 },
    { productId, audience: 'wholesale', unit: 'piece', minQty: 1, priceToman: 80_000 },
  ]);
  await db.insert(lots).values({
    id: lotId,
    productId,
    lotNo: 'DISC-L1',
    receivedQty: 1000,
    purchaseUnitCostToman: 40_000,
    qcStatus: 'passed',
  });
  await db.insert(inventory).values({
    productId,
    lotId,
    source: 'physical',
    onHandQty: 1000,
    reservedQty: 0,
  });
}, 180_000);

afterAll(async () => {
  await client?.close();
});

describe('discount administration + redemption', () => {
  it('percent code redeems server-side and records usage + snapshot', async () => {
    const cust = await makeCustomer('09121110001');
    await createDiscount(db, actorId, { code: 'SAVE10', kind: 'percent', percent: 10 });
    await refill(cust.cartId, 2); // subtotal 200_000
    const orderId = await createOrderFromCart(db, orderArgs(cust, { discountCode: 'save10' }));
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(order.discountToman).toBe(20_000);
    expect(order.discountCode).toBe('SAVE10');
    expect(order.totalToman).toBe(200_000 - 20_000 + 45_000);
    expect((await discountRow('SAVE10'))?.usedCount).toBe(1);
  });

  it('fixed code is capped at subtotal (total never negative)', async () => {
    const cust = await makeCustomer('09121110002');
    await createDiscount(db, actorId, { code: 'FIXEDBIG', kind: 'fixed', amountToman: 500_000 });
    await refill(cust.cartId, 1); // subtotal 100_000
    const orderId = await createOrderFromCart(db, orderArgs(cust, { discountCode: 'FIXEDBIG' }));
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(order.discountToman).toBe(100_000);
    expect(order.totalToman).toBe(45_000); // shipping only
  });

  it('duplicate code is rejected case-insensitively', async () => {
    await createDiscount(db, actorId, { code: 'DUP10', kind: 'percent', percent: 5 });
    await expect(
      createDiscount(db, actorId, { code: 'dup10', kind: 'percent', percent: 5 }),
    ).rejects.toMatchObject({ code: 'code_taken' });
  });

  it('rejects inactive, expired and not-yet-started codes', async () => {
    const cust = await makeCustomer('09121110003');
    await createDiscount(db, actorId, { code: 'OFFCODE', kind: 'percent', percent: 5, isActive: false });
    await createDiscount(db, actorId, {
      code: 'OLDCODE',
      kind: 'percent',
      percent: 5,
      activeUntil: new Date(Date.now() - 1000),
    });
    await createDiscount(db, actorId, {
      code: 'FUTURE1',
      kind: 'percent',
      percent: 5,
      activeFrom: new Date(Date.now() + 3600_000),
    });
    for (const code of ['OFFCODE', 'OLDCODE', 'FUTURE1']) {
      await refill(cust.cartId, 1);
      await expect(
        createOrderFromCart(db, orderArgs(cust, { discountCode: code })),
      ).rejects.toMatchObject({ code: 'invalid_discount' });
    }
  });

  it('enforces minimum subtotal (boundary inclusive)', async () => {
    const cust = await makeCustomer('09121110004');
    await createDiscount(db, actorId, {
      code: 'MIN300',
      kind: 'percent',
      percent: 10,
      minSubtotalToman: 300_000,
    });
    await refill(cust.cartId, 2); // 200_000 < 300_000
    await expect(
      createOrderFromCart(db, orderArgs(cust, { discountCode: 'MIN300' })),
    ).rejects.toMatchObject({ code: 'discount_min_subtotal' });
    await refill(cust.cartId, 3); // exactly 300_000 → allowed
    const orderId = await createOrderFromCart(db, orderArgs(cust, { discountCode: 'MIN300' }));
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(order.discountToman).toBe(30_000);
  });

  it('enforces global maxUses sequentially', async () => {
    const cust = await makeCustomer('09121110005');
    await createDiscount(db, actorId, { code: 'ONCE1', kind: 'percent', percent: 5, maxUses: 1 });
    await refill(cust.cartId, 1);
    await createOrderFromCart(db, orderArgs(cust, { discountCode: 'ONCE1' }));
    await refill(cust.cartId, 1);
    await expect(
      createOrderFromCart(db, orderArgs(cust, { discountCode: 'ONCE1' })),
    ).rejects.toMatchObject({ code: 'discount_exhausted' });
    expect((await discountRow('ONCE1'))?.usedCount).toBe(1);
  });

  it('concurrent redemptions cannot overshoot maxUses', async () => {
    const cust = await makeCustomer('09121110006');
    const cart2Id = randomUUID();
    await db.insert(carts).values({ id: cart2Id, userId: cust.userId, customerId: cust.customerId });
    await createDiscount(db, actorId, { code: 'RACE1', kind: 'percent', percent: 5, maxUses: 1 });
    await refill(cust.cartId, 1);
    await refill(cart2Id, 1);
    const settled = await Promise.allSettled([
      createOrderFromCart(db, orderArgs(cust, { discountCode: 'RACE1', cartId: cust.cartId })),
      createOrderFromCart(db, orderArgs(cust, { discountCode: 'RACE1', cartId: cart2Id })),
    ]);
    const fulfilled = settled.filter((s) => s.status === 'fulfilled');
    expect(fulfilled).toHaveLength(1);
    expect((await discountRow('RACE1'))?.usedCount).toBe(1);
    const withCode = await db.select().from(orders).where(eq(orders.discountCode, 'RACE1'));
    expect(withCode).toHaveLength(1);
    // The loser (whichever cart was not consumed) now hits the cap cleanly.
    await refill(cust.cartId, 1);
    await expect(
      createOrderFromCart(db, orderArgs(cust, { discountCode: 'RACE1', cartId: cust.cartId })),
    ).rejects.toMatchObject({ code: 'discount_exhausted' });
  });

  it('enforces per-customer cap while other customers can still redeem', async () => {
    const a = await makeCustomer('09121110007');
    const b = await makeCustomer('09121110008');
    await createDiscount(db, actorId, {
      code: 'PERCUST1',
      kind: 'percent',
      percent: 5,
      maxUsesPerCustomer: 1,
    });
    await refill(a.cartId, 1);
    await createOrderFromCart(db, orderArgs(a, { discountCode: 'PERCUST1' }));
    await refill(a.cartId, 1);
    await expect(
      createOrderFromCart(db, orderArgs(a, { discountCode: 'PERCUST1' })),
    ).rejects.toMatchObject({ code: 'discount_per_customer_limit' });
    await refill(b.cartId, 1);
    const bOrder = await createOrderFromCart(db, orderArgs(b, { discountCode: 'PERCUST1' }));
    expect(bOrder).toBeTruthy();
  });

  it('audience-restricted codes keep retail/wholesale behavior', async () => {
    const cust = await makeCustomer('09121110009');
    await createDiscount(db, actorId, {
      code: 'WHOLE20',
      kind: 'percent',
      percent: 20,
      audience: 'wholesale',
    });
    await refill(cust.cartId, 1);
    await expect(
      createOrderFromCart(db, orderArgs(cust, { discountCode: 'WHOLE20', audience: 'retail' })),
    ).rejects.toMatchObject({ code: 'invalid_discount' });
    await refill(cust.cartId, 1);
    const orderId = await createOrderFromCart(
      db,
      orderArgs(cust, { discountCode: 'WHOLE20', audience: 'wholesale' }),
    );
    const [order] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(order.discountToman).toBe(16_000); // 20% of wholesale 80_000
  });

  it('idempotent replay does not double-count usage', async () => {
    const cust = await makeCustomer('09121110010');
    await createDiscount(db, actorId, { code: 'IDEM10', kind: 'percent', percent: 10, maxUses: 5 });
    await refill(cust.cartId, 1);
    const key = randomUUID();
    const first = await createOrderFromCart(db, orderArgs(cust, { discountCode: 'IDEM10', idempotencyKey: key }));
    const second = await createOrderFromCart(db, orderArgs(cust, { discountCode: 'IDEM10', idempotencyKey: key }));
    expect(second).toBe(first);
    expect((await discountRow('IDEM10'))?.usedCount).toBe(1);
  });

  it('used codes cannot be deleted; deactivation preserves order history', async () => {
    const row = await discountRow('SAVE10');
    await expect(deleteDiscount(db, actorId, row.id)).rejects.toMatchObject({
      code: 'has_redemptions',
    });
    await setDiscountActive(db, actorId, row.id, false);
    const withCode = await db.select().from(orders).where(eq(orders.discountCode, 'SAVE10'));
    expect(withCode.length).toBeGreaterThanOrEqual(1);
    expect(withCode[0].discountToman).toBe(20_000); // snapshot intact
  });

  it('detail stats count only paid, non-cancelled orders as sales', async () => {
    const row = await discountRow('SAVE10');
    const detail = await getAdminDiscountDetail(db, row.id);
    expect(detail).not.toBeNull();
    // SAVE10's order is unpaid in this fixture → not a successful sale yet.
    expect(detail?.stats.successfulOrders).toBe(0);
    expect(detail?.stats.successfulSalesToman).toBe(0);
    const [ord] = await db.select().from(orders).where(eq(orders.discountCode, 'SAVE10'));
    await db.update(orders).set({ paymentStatus: 'paid' }).where(eq(orders.id, ord.id));
    const after = await getAdminDiscountDetail(db, row.id);
    expect(after?.stats.successfulOrders).toBe(1);
    expect(after?.stats.successfulDiscountToman).toBe(20_000);
    expect(after?.stats.successfulSalesToman).toBe(225_000);
  });

  it('mutations are audit-logged', async () => {
    const logs = await db.select().from(auditLogs).where(eq(auditLogs.entityType, 'discount'));
    const actions = logs.map((l) => l.action);
    expect(actions).toContain('admin_discount_created');
    expect(actions).toContain('admin_discount_deactivated');
    expect(logs.every((l) => l.actorUserId === actorId)).toBe(true);
  });
});
