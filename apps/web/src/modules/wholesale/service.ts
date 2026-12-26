import { desc, eq } from 'drizzle-orm';
import type { Db } from '@/db/client';
import { auditLogs, products, quotationItems, quotations } from '@/db/schema';
import type { SellingUnit } from '@/modules/catalog/types';

/** Create a quotation (استعلام/پیش‌فاکتور) request from the customer panel. */
export async function createQuotationRequest(
  db: Db,
  args: {
    customerId: string;
    userId: string;
    productId: string;
    unit: SellingUnit;
    qty: number;
    note?: string | null;
  },
) {
  const [product] = await db.select().from(products).where(eq(products.id, args.productId)).limit(1);
  if (!product || product.status !== 'active') return null;
  const allowed = (product.sellingUnits as SellingUnit[]) ?? [];
  if (!allowed.includes(args.unit)) return null;

  const [row] = await db
    .insert(quotations)
    .values({ customerId: args.customerId, status: 'requested', notes: args.note ?? null })
    .returning();
  await db.insert(quotationItems).values({
    quotationId: row.id,
    productId: product.id,
    unit: args.unit,
    qty: args.qty,
    unitPriceToman: null,
    note: args.note ?? null,
  });
  await db.insert(auditLogs).values({
    actorUserId: args.userId,
    action: 'quotation_requested',
    entityType: 'quotation',
    entityId: row.id,
    meta: { productSku: product.sku, unit: args.unit, qty: args.qty },
  });
  return row;
}

export async function listCustomerQuotations(db: Db, customerId: string) {
  const rows = await db
    .select({ quotation: quotations, item: quotationItems, product: products })
    .from(quotations)
    .leftJoin(quotationItems, eq(quotationItems.quotationId, quotations.id))
    .leftJoin(products, eq(quotationItems.productId, products.id))
    .where(eq(quotations.customerId, customerId))
    .orderBy(desc(quotations.createdAt));
  const byId = new Map<string, { quotation: (typeof quotations.$inferSelect); items: typeof rows }>();
  for (const r of rows) {
    const existing = byId.get(r.quotation.id);
    if (existing) existing.items.push(r);
    else byId.set(r.quotation.id, { quotation: r.quotation, items: [r] });
  }
  return [...byId.values()];
}
