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
  categories,
  customers,
  orders,
  products,
  users,
} from '@/db/schema';
import * as schema from '@/db/schema';
import {
  CategoryError,
  createCategory,
  deleteCategory,
  listAdminCategories,
  setCategoryActive,
  updateCategory,
} from './service';

const migrationsFolder = join(dirname(fileURLToPath(import.meta.url)), '../../../drizzle');

let db: Db;
let client: PGlite;
let actorId: string;
let customerId: string;
let productId: string;
let orderId: string;

beforeAll(async () => {
  client = new PGlite();
  db = drizzlePglite(client, { schema }) as unknown as Db;
  await migrate(db as never, { migrationsFolder });

  actorId = randomUUID();
  customerId = randomUUID();
  productId = randomUUID();
  orderId = randomUUID();

  await db.insert(users).values({
    id: actorId,
    phone: '09128888888',
    name: 'مدیر تست',
    passwordHash: 'x',
    role: 'admin',
  });
  await db.insert(customers).values({ id: customerId, userId: actorId, type: 'retail', city: 'تهران' });
}, 180_000);

afterAll(async () => {
  await client?.close();
});

async function createTestProduct(categoryId: string) {
  await db.insert(products).values({
    id: productId,
    sku: 'CAT-TEST-1',
    slug: 'cat-test-product',
    nameFa: 'محصول تست دسته',
    categoryId,
    moq: 1,
    sellingUnits: ['piece'],
    status: 'active',
  });
}

describe('admin category management', () => {
  let rootId = '';
  let childId = '';
  let grandchildId = '';

  it('creates root and nested categories; listing includes counts', async () => {
    const root = await createCategory(db, actorId, {
      nameFa: 'دسته تست اصلی',
      slug: 'cat-test-root',
      sortOrder: 5,
    });
    rootId = root.id;
    const child = await createCategory(db, actorId, {
      nameFa: 'زیر دسته تست',
      slug: 'cat-test-child',
      parentId: rootId,
    });
    childId = child.id;
    const grandchild = await createCategory(db, actorId, {
      nameFa: 'نوه تست',
      slug: 'cat-test-grandchild',
      parentId: childId,
    });
    grandchildId = grandchild.id;

    const rows = await listAdminCategories(db);
    const rootRow = rows.find((r) => r.id === rootId);
    expect(rootRow?.directChildCount).toBe(1);
    expect(rootRow?.directProductCount).toBe(0);
    expect(rootRow?.showInMenu).toBe(true);
  });

  it('rejects duplicate slug', async () => {
    await expect(
      createCategory(db, actorId, { nameFa: 'تکراری', slug: 'cat-test-root' }),
    ).rejects.toMatchObject({ code: 'slug_taken' });
  });

  it('rejects invalid slug and unknown parent', async () => {
    await expect(
      createCategory(db, actorId, { nameFa: 'نامعتبر', slug: 'نام فارسی' }),
    ).rejects.toMatchObject({ code: 'invalid_slug' });
    await expect(
      createCategory(db, actorId, {
        nameFa: 'یتیم',
        slug: 'cat-test-orphan',
        parentId: randomUUID(),
      }),
    ).rejects.toMatchObject({ code: 'invalid_parent' });
  });

  it('prevents cycles: self-parent and descendant-parent', async () => {
    await expect(
      updateCategory(db, actorId, rootId, {
        nameFa: 'دسته تست اصلی',
        slug: 'cat-test-root',
        parentId: rootId,
      }),
    ).rejects.toMatchObject({ code: 'cycle_detected' });
    await expect(
      updateCategory(db, actorId, rootId, {
        nameFa: 'دسته تست اصلی',
        slug: 'cat-test-root',
        parentId: grandchildId,
      }),
    ).rejects.toMatchObject({ code: 'cycle_detected' });
  });

  it('allows valid reparenting and renaming (incl. sortOrder, image, menu flag)', async () => {
    const moved = await updateCategory(db, actorId, grandchildId, {
      nameFa: 'نوهٔ جابه‌جا شده',
      slug: 'cat-test-grandchild',
      parentId: rootId,
      sortOrder: 7,
      showInMenu: false,
      imageUrl: 'https://cdn.example.com/cat.jpg',
      imageAltFa: 'تصویر دستهٔ تست',
    });
    expect(moved.parentId).toBe(rootId);
    expect(moved.sortOrder).toBe(7);
    expect(moved.showInMenu).toBe(false);
    expect(moved.imageUrl).toBe('https://cdn.example.com/cat.jpg');
    expect(moved.imageAltFa).toBe('تصویر دستهٔ تست');
    // move back under child for the delete-guard tests below
    await updateCategory(db, actorId, grandchildId, {
      nameFa: 'نوهٔ جابه‌جا شده',
      slug: 'cat-test-grandchild',
      parentId: childId,
    });
  });

  it('slug change to a taken slug is rejected; own slug is allowed', async () => {
    await expect(
      updateCategory(db, actorId, childId, {
        nameFa: 'زیر دسته تست',
        slug: 'cat-test-root',
        parentId: rootId,
      }),
    ).rejects.toMatchObject({ code: 'slug_taken' });
  });

  it('deactivating a category with products preserves product and order history', async () => {
    await createTestProduct(childId);
    await db.insert(orders).values({
      id: orderId,
      customerId,
      userId: actorId,
      status: 'pending_payment',
      totalToman: 100_000,
    });
    const before = await db.select().from(products).where(eq(products.id, productId));
    expect(before).toHaveLength(1);

    await setCategoryActive(db, actorId, childId, false);

    const [cat] = await db.select().from(categories).where(eq(categories.id, childId));
    expect(cat.isActive).toBe(false);
    const [prod] = await db.select().from(products).where(eq(products.id, productId));
    expect(prod).toBeDefined();
    expect(prod.categoryId).toBe(childId);
    const [ord] = await db.select().from(orders).where(eq(orders.id, orderId));
    expect(ord).toBeDefined();

    const rows = await listAdminCategories(db);
    expect(rows.find((r) => r.id === childId)?.directProductCount).toBe(1);
  });

  it('delete is refused with children or products; empty leaf deletes cleanly', async () => {
    // root has a child → refused
    await expect(deleteCategory(db, actorId, rootId)).rejects.toMatchObject({
      code: 'has_children',
    });
    // child still has the grandchild → refused for children first…
    await expect(deleteCategory(db, actorId, childId)).rejects.toMatchObject({
      code: 'has_children',
    });
    expect(CategoryError).toBeDefined();

    // grandchild is an empty leaf → deletes
    await deleteCategory(db, actorId, grandchildId);

    // …now child has a product but no children → refused for products
    await expect(deleteCategory(db, actorId, childId)).rejects.toMatchObject({
      code: 'has_products',
    });
    const [gone] = await db.select().from(categories).where(eq(categories.id, grandchildId));
    expect(gone).toBeUndefined();
    // product + order still intact afterwards
    const [prod] = await db.select().from(products).where(eq(products.id, productId));
    expect(prod).toBeDefined();
  });

  it('every mutation wrote an audit log row', async () => {
    const logs = await db
      .select()
      .from(auditLogs)
      .where(eq(auditLogs.entityType, 'category'));
    const actions = logs.map((l) => l.action);
    expect(actions).toContain('admin_category_created');
    expect(actions).toContain('admin_category_updated');
    expect(actions).toContain('admin_category_deactivated');
    expect(actions).toContain('admin_category_deleted');
    expect(logs.every((l) => l.actorUserId === actorId)).toBe(true);
  });
});
