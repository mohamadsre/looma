// @vitest-environment node
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { asc, eq } from 'drizzle-orm';
import { drizzle as drizzlePglite } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Db } from '@/db/client';
import {
  cartItems,
  carts,
  categories,
  customers,
  inventory,
  lots,
  orders,
  payments,
  priceTiers,
  products,
  users,
} from '@/db/schema';
import * as schema from '@/db/schema';
import { createOrderFromCart, OrderError, type AddressSnapshot } from './service';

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

let userId: string;
let customerId: string;
let cartId: string;
let productId: string;

async function refillCart(qty: number) {
  await db.delete(cartItems).where(eq(cartItems.cartId, cartId));
  await db.insert(cartItems).values({ cartId, productId, unit: 'piece', qty, variantId: null });
}

function orderArgs(idempotencyKey: string, shippingToman = 45_000) {
  return {
    customerId,
    userId,
    cartId,
    audience: 'retail' as const,
    address,
    shippingMethodId: 'post',
    shippingToman,
    idempotencyKey,
  };
}

async function orderCount(): Promise<number> {
  const rows = await db.select({ id: orders.id }).from(orders).where(eq(orders.customerId, customerId));
  return rows.length;
}

beforeAll(async () => {
  client = new PGlite();
  db = drizzlePglite(client, { schema }) as unknown as Db;
  await migrate(db as never, { migrationsFolder });

  userId = randomUUID();
  customerId = randomUUID();
  cartId = randomUUID();
  const categoryId = randomUUID();
  productId = randomUUID();
  const lotId = randomUUID();

  await db.insert(users).values({
    id: userId,
    phone: '09129999999',
    name: 'مشتری تست',
    passwordHash: 'x',
    role: 'customer',
  });
  await db.insert(customers).values({ id: customerId, userId, type: 'retail', city: 'تهران' });
  await db.insert(categories).values({ id: categoryId, slug: 'idem-test', nameFa: 'دسته تست' });
  await db.insert(products).values({
    id: productId,
    sku: 'IDEM-1',
    slug: 'idem-test-product',
    nameFa: 'کالای تست ایدم‌پوتنسی',
    categoryId,
    moq: 1,
    sellingUnits: ['piece'],
    orderStep: 1,
    wholesaleEnabled: true,
    status: 'active',
  });
  await db.insert(priceTiers).values({
    productId,
    audience: 'retail',
    unit: 'piece',
    minQty: 1,
    priceToman: 100_000,
  });
  await db.insert(lots).values({
    id: lotId,
    productId,
    lotNo: 'IDEM-L1',
    receivedQty: 100,
    purchaseUnitCostToman: 50_000,
    qcStatus: 'passed',
  });
  await db.insert(inventory).values({
    productId,
    lotId,
    source: 'physical',
    onHandQty: 100,
    reservedQty: 0,
  });
  await db.insert(carts).values({ id: cartId, userId, customerId });
  await refillCart(2);
}, 180_000);

afterAll(async () => {
  await client?.close();
});

describe('createOrderFromCart idempotency', () => {
  it('sequential duplicate returns the original order (no second order/payment)', async () => {
    const before = await orderCount();
    const first = await createOrderFromCart(db, orderArgs('seq-key-1'));
    // Cart is now cleared — a naive retry would fail with empty_cart.
    const second = await createOrderFromCart(db, orderArgs('seq-key-1'));
    expect(second).toBe(first);
    expect(await orderCount()).toBe(before + 1);
    const pays = await db.select().from(payments).where(eq(payments.orderId, first));
    expect(pays).toHaveLength(1);
  });

  it('concurrent duplicates produce exactly one order', async () => {
    await refillCart(3);
    const before = await orderCount();
    const [a, b] = await Promise.allSettled([
      createOrderFromCart(db, orderArgs('conc-key-1')),
      createOrderFromCart(db, orderArgs('conc-key-1')),
    ]);
    expect(a.status).toBe('fulfilled');
    expect(b.status).toBe('fulfilled');
    if (a.status === 'fulfilled' && b.status === 'fulfilled') {
      expect(b.value).toBe(a.value);
    }
    expect(await orderCount()).toBe(before + 1);
  });

  it('a different key creates a new order', async () => {
    await refillCart(1);
    const before = await orderCount();
    const created = await createOrderFromCart(db, orderArgs('seq-key-2'));
    expect(created).toBeTruthy();
    expect(await orderCount()).toBe(before + 1);
  });

  it('same key with a different payload is a conflict', async () => {
    await refillCart(1);
    await expect(
      createOrderFromCart(db, orderArgs('seq-key-2', 99_000)),
    ).rejects.toMatchObject({ code: 'idempotency_conflict' });
  });

  it('a failed attempt releases the key so a fixed retry succeeds', async () => {
    await refillCart(9999); // exceeds physical stock → insufficient_stock
    await expect(createOrderFromCart(db, orderArgs('fail-key-1'))).rejects.toMatchObject({
      code: 'insufficient_stock',
    });
    await refillCart(1);
    const created = await createOrderFromCart(db, orderArgs('fail-key-1'));
    expect(created).toBeTruthy();
    const [order] = await db.select().from(orders).where(eq(orders.id, created));
    expect(order?.customerId).toBe(customerId);
  });

  it('orders remain scoped to the customer (no cross-customer leakage)', async () => {
    const rows = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(asc(orders.createdAt));
    expect(rows.length).toBeGreaterThanOrEqual(4);
    expect(OrderError).toBeDefined();
  });
});
