'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { getSessionCustomer } from '@/lib/auth';
import { createQuotationRequest } from '@/modules/wholesale/service';
import type { SellingUnit } from '@/modules/catalog/types';

const schema = z.object({
  productId: z.uuid(),
  unit: z.enum(['meter', 'roll', 'piece', 'sample']),
  qty: z.coerce.number().int().min(1).max(1000000),
  note: z.string().trim().max(1000).optional(),
});

export async function createQuotationAction(formData: FormData) {
  const parsed = schema.safeParse({
    productId: formData.get('productId'),
    unit: formData.get('unit'),
    qty: formData.get('qty'),
    note: formData.get('note') || undefined,
  });
  if (!parsed.success) redirect('/account/quotations/new?error=invalid');
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.user || !session.customer) redirect('/login?next=/account/quotations/new');
  const row = await createQuotationRequest(db, {
    customerId: session.customer.id,
    userId: session.user.id,
    productId: parsed.data.productId,
    unit: parsed.data.unit as SellingUnit,
    qty: parsed.data.qty,
    note: parsed.data.note ?? null,
  });
  if (!row) redirect('/account/quotations/new?error=invalid');
  revalidatePath('/account/quotations');
  redirect('/account/quotations?created=1');
}
