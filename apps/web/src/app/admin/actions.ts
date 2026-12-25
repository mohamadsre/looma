'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { getSessionUser } from '@/lib/auth';
import {
  addCustomerNote,
  isAdminRole,
  priceQuotation,
  setCustomerClassification,
} from '@/modules/admin/service';
import type { CustomerType, WholesaleStatus } from '@/modules/customers/types';

async function requireAdmin() {
  const db = await getDb();
  const user = await getSessionUser(db);
  if (!user) redirect('/login?next=/admin');
  if (!isAdminRole(user.role)) redirect('/account');
  return { db, user };
}

const classificationSchema = z.object({
  customerId: z.uuid(),
  type: z.enum(['retail', 'professional', 'wholesale', 'manufacturer', 'organization']),
  wholesaleStatus: z.enum(['none', 'pending', 'approved', 'rejected', 'needs_info']),
});

export async function setClassificationAction(formData: FormData) {
  const parsed = classificationSchema.safeParse({
    customerId: formData.get('customerId'),
    type: formData.get('type'),
    wholesaleStatus: formData.get('wholesaleStatus'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await setCustomerClassification(db, user.id, parsed.data.customerId, {
    type: parsed.data.type as CustomerType,
    wholesaleStatus: parsed.data.wholesaleStatus as WholesaleStatus,
  });
  revalidatePath(`/admin/customers/${parsed.data.customerId}`);
  revalidatePath('/admin/customers');
}

const noteSchema = z.object({
  customerId: z.uuid(),
  note: z.string().trim().min(1).max(2000),
});

export async function addNoteAction(formData: FormData) {
  const parsed = noteSchema.safeParse({
    customerId: formData.get('customerId'),
    note: formData.get('note'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await addCustomerNote(db, user.id, parsed.data.customerId, parsed.data.note);
  revalidatePath(`/admin/customers/${parsed.data.customerId}`);
}

const priceSchema = z.object({
  quotationId: z.uuid(),
  totalToman: z.coerce.number().int().min(0).max(999999999999),
});

export async function priceQuotationAction(formData: FormData) {
  const parsed = priceSchema.safeParse({
    quotationId: formData.get('quotationId'),
    totalToman: formData.get('totalToman'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await priceQuotation(db, user.id, parsed.data.quotationId, parsed.data.totalToman);
  revalidatePath('/admin/quotations');
  revalidatePath('/account/quotations');
}

