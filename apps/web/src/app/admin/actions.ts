'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { getSessionUser } from '@/lib/auth';
import {
  addCustomerNote,
  createAdminLot,
  deleteCustomerPrice,
  isAdminRole,
  priceQuotation,
  replaceProductTiers,
  setCustomerClassification,
  setCustomerPrice,
  setLotQcStatus,
  updateAdminProduct,
  type TierRowInput,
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



const productUpdateSchema = z.object({
  productId: z.uuid(),
  nameFa: z.string().trim().min(2),
  categoryId: z.string().uuid().optional(),
  composition: z.string().trim().max(200).optional(),
  widthCm: z.coerce.number().int().min(0).max(1000).optional(),
  gsm: z.coerce.number().int().min(0).max(10000).optional(),
  weightGrams: z.coerce.number().int().min(0).max(100000).optional(),
  weaveType: z.string().trim().max(80).optional(),
  colorFa: z.string().trim().max(80).optional(),
  colorCode: z.string().trim().max(20).optional(),
  pattern: z.string().trim().max(80).optional(),
  texture: z.string().trim().max(80).optional(),
  applicationFa: z.string().trim().max(200).optional(),
  brandName: z.string().trim().max(120).optional(),
  supplySourceType: z.enum(['', 'looma_exclusive', 'direct_producer', 'official_rep', 'wholesaler', 'custom_order']),
  moq: z.coerce.number().int().min(1).max(1000000),
  sampleAvailable: z.string().optional(),
  careInstructionsFa: z.string().trim().max(2000).optional(),
  status: z.enum(['active', 'draft', 'archived']),
  isFeatured: z.string().optional(),
});

const ALLOWED_UNITS = ['meter', 'roll', 'piece', 'sample'] as const;

export async function updateProductAction(formData: FormData) {
  const parsed = productUpdateSchema.safeParse({
    productId: formData.get('productId'),
    nameFa: formData.get('nameFa'),
    categoryId: formData.get('categoryId') || undefined,
    composition: formData.get('composition') || undefined,
    widthCm: formData.get('widthCm') || undefined,
    gsm: formData.get('gsm') || undefined,
    weightGrams: formData.get('weightGrams') || undefined,
    weaveType: formData.get('weaveType') || undefined,
    colorFa: formData.get('colorFa') || undefined,
    colorCode: formData.get('colorCode') || undefined,
    pattern: formData.get('pattern') || undefined,
    texture: formData.get('texture') || undefined,
    applicationFa: formData.get('applicationFa') || undefined,
    brandName: formData.get('brandName') || undefined,
    supplySourceType: formData.get('supplySourceType') ?? '',
    moq: formData.get('moq'),
    sampleAvailable: formData.get('sampleAvailable') || undefined,
    careInstructionsFa: formData.get('careInstructionsFa') || undefined,
    status: formData.get('status'),
    isFeatured: formData.get('isFeatured') || undefined,
  });
  if (!parsed.success) return;
  const sellingUnits = ALLOWED_UNITS.filter((u) => formData.get(`unit_${u}`) === '1');
  if (sellingUnits.length === 0) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await updateAdminProduct(db, user.id, d.productId, {
    nameFa: d.nameFa,
    categoryId: d.categoryId ?? null,
    composition: d.composition ?? null,
    widthCm: d.widthCm ?? null,
    gsm: d.gsm ?? null,
    weightGrams: d.weightGrams ?? null,
    weaveType: d.weaveType ?? null,
    colorFa: d.colorFa ?? null,
    colorCode: d.colorCode ?? null,
    pattern: d.pattern ?? null,
    texture: d.texture ?? null,
    applicationFa: d.applicationFa ?? null,
    brandName: d.brandName ?? null,
    supplySourceType: d.supplySourceType || null,
    moq: d.moq,
    sellingUnits: [...sellingUnits],
    sampleAvailable: d.sampleAvailable === '1',
    careInstructionsFa: d.careInstructionsFa ?? null,
    status: d.status,
    isFeatured: d.isFeatured === '1',
  });
  revalidatePath(`/admin/products/${d.productId}`);
  revalidatePath('/admin/products');
}

const AUDIENCES = ['retail', 'professional', 'wholesale'] as const;

export async function replaceTiersAction(formData: FormData) {
  const productId = String(formData.get('productId') ?? '');
  if (!productId) return;
  const rows: TierRowInput[] = [];
  for (let i = 0; i < 40; i++) {
    const audience = String(formData.get(`tier_audience_${i}`) ?? '');
    const unit = String(formData.get(`tier_unit_${i}`) ?? '');
    const minQty = Number(formData.get(`tier_minQty_${i}`) ?? NaN);
    const priceToman = Number(formData.get(`tier_price_${i}`) ?? NaN);
    if (!AUDIENCES.includes(audience as never)) continue;
    if (!ALLOWED_UNITS.includes(unit as never)) continue;
    if (!Number.isInteger(minQty) || minQty < 1) continue;
    if (!Number.isInteger(priceToman) || priceToman < 0) continue;
    rows.push({ audience, unit, minQty, priceToman });
  }
  const { db, user } = await requireAdmin();
  await replaceProductTiers(db, user.id, productId, rows);
  revalidatePath(`/admin/products/${productId}`);
}

const lotSchema = z.object({
  productId: z.uuid(),
  lotNo: z.string().trim().min(1).max(60),
  receivedQty: z.coerce.number().int().min(1).max(100000000),
  purchaseUnitCostToman: z.coerce.number().int().min(0).max(999999999999).optional(),
  qcStatus: z.enum(['pending', 'passed', 'failed']),
});

export async function createLotAction(formData: FormData) {
  const parsed = lotSchema.safeParse({
    productId: formData.get('productId'),
    lotNo: formData.get('lotNo'),
    receivedQty: formData.get('receivedQty'),
    purchaseUnitCostToman: formData.get('purchaseUnitCostToman') || undefined,
    qcStatus: formData.get('qcStatus'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  try {
    await createAdminLot(db, user.id, parsed.data);
  } catch {
    return; // e.g. duplicate lotNo — surfaced on next render via absence
  }
  revalidatePath(`/admin/products/${parsed.data.productId}`);
}

const qcSchema = z.object({ lotId: z.uuid(), decision: z.enum(['passed', 'failed']) });

export async function lotQcAction(formData: FormData) {
  const parsed = qcSchema.safeParse({
    lotId: formData.get('lotId'),
    decision: formData.get('decision'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await setLotQcStatus(db, user.id, parsed.data.lotId, parsed.data.decision);
  revalidatePath('/admin/products');
}

const customerPriceSchema = z.object({
  customerId: z.uuid(),
  productId: z.uuid(),
  unit: z.enum(['meter', 'roll', 'piece', 'sample']),
  priceToman: z.coerce.number().int().min(0).max(999999999999),
});

export async function setCustomerPriceAction(formData: FormData) {
  const parsed = customerPriceSchema.safeParse({
    customerId: formData.get('customerId'),
    productId: formData.get('productId'),
    unit: formData.get('unit'),
    priceToman: formData.get('priceToman'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await setCustomerPrice(db, user.id, parsed.data);
  revalidatePath(`/admin/customers/${parsed.data.customerId}`);
}

const delCustomerPriceSchema = z.object({ id: z.uuid(), customerId: z.uuid() });

export async function deleteCustomerPriceAction(formData: FormData) {
  const parsed = delCustomerPriceSchema.safeParse({
    id: formData.get('id'),
    customerId: formData.get('customerId'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await deleteCustomerPrice(db, user.id, parsed.data.id);
  revalidatePath(`/admin/customers/${parsed.data.customerId}`);
}
