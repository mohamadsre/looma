'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { getSessionUser } from '@/lib/auth';
import {
  addCustomerNote,
  addProductMedia,
  moveProductMedia,
  setMediaCatalogHero,
  setMediaVariant,
  updateCatalogSettings,
  createAdminLot,
  createOffer,
  createSupplier,
  deleteCustomerPrice,
  deleteProductMedia,
  isAdminRole,
  MinPriceViolationError,
  priceQuotation,
  recordManualPayment,
  replaceProductTiers,
  setArticleAudience,
  setArticleStatus,
  setCustomerClassification,
  setCustomerCreditTerms,
  setCustomerPrice,
  setLotQcStatus,
  setOfferVerification,
  updateAdminOrder,
  updateAdminProduct,
  updateOffer,
  updateSupplier,
  CategoryError,
  createCategory,
  updateCategory,
  setCategoryActive,
  deleteCategory,
  DiscountError,
  createDiscount,
  updateDiscount,
  setDiscountActive,
  deleteDiscount,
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
  type: z.enum(['retail', 'professional', 'wholesale', 'manufacturer', 'organization', 'representative']),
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
  descriptionFa: z.string().trim().max(5000).optional(),
  sizeFa: z.string().trim().max(80).optional(),
  seasonFa: z.string().trim().max(80).optional(),
  orderStep: z.coerce.number().int().min(1).max(100000).optional(),
  wholesaleEnabled: z.string().optional(),
  minSalePriceToman: z.coerce.number().int().min(0).max(999999999999).optional(),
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
    descriptionFa: formData.get('descriptionFa') || undefined,
    sizeFa: formData.get('sizeFa') || undefined,
    seasonFa: formData.get('seasonFa') || undefined,
    orderStep: formData.get('orderStep') || undefined,
    wholesaleEnabled: formData.get('wholesaleEnabled') || undefined,
    minSalePriceToman: formData.get('minSalePriceToman') || undefined,
    status: formData.get('status'),
    isFeatured: formData.get('isFeatured') || undefined,
  });
  if (!parsed.success) return;
  const sellingUnits = ALLOWED_UNITS.filter((u) => formData.get(`unit_${u}`) === '1');
  if (sellingUnits.length === 0) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  try {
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
      descriptionFa: d.descriptionFa ?? null,
      sizeFa: d.sizeFa ?? null,
      seasonFa: d.seasonFa ?? null,
      orderStep: d.orderStep ?? 1,
      wholesaleEnabled: d.wholesaleEnabled === '1',
      status: d.status,
      isFeatured: d.isFeatured === '1',
      minSalePriceToman: d.minSalePriceToman ?? null,
    });
  } catch (err) {
    if (err instanceof MinPriceViolationError) redirect(`/admin/products/${d.productId}?error=min_price`);
    throw err;
  }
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
  try {
    await replaceProductTiers(db, user.id, productId, rows);
  } catch (err) {
    if (err instanceof MinPriceViolationError) redirect(`/admin/products/${productId}?error=min_price`);
    throw err;
  }
  revalidatePath(`/admin/products/${productId}`);
}

const lotSchema = z.object({
  productId: z.uuid(),
  lotNo: z.string().trim().min(1).max(60),
  receivedQty: z.coerce.number().int().min(1).max(100000000),
  purchaseUnitCostToman: z.coerce.number().int().min(0).max(999999999999).optional(),
  qcStatus: z.enum(['pending', 'passed', 'failed']),
  locationFa: z.string().trim().max(120).optional(),
});

export async function createLotAction(formData: FormData) {
  const parsed = lotSchema.safeParse({
    productId: formData.get('productId'),
    lotNo: formData.get('lotNo'),
    receivedQty: formData.get('receivedQty'),
    purchaseUnitCostToman: formData.get('purchaseUnitCostToman') || undefined,
    qcStatus: formData.get('qcStatus'),
    locationFa: formData.get('locationFa') || undefined,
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
  try {
    await setCustomerPrice(db, user.id, parsed.data);
  } catch (err) {
    if (err instanceof MinPriceViolationError) redirect(`/admin/customers/${parsed.data.customerId}?error=min_price`);
    throw err;
  }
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

/* ------------------------------------------------------ suppliers/offers */

const supplierSchema = z.object({
  name: z.string().trim().min(2).max(160),
  contactName: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(32).optional(),
  email: z.string().trim().max(160).optional(),
  paymentTerms: z.string().trim().max(200).optional(),
  leadTimeDays: z.coerce.number().int().min(0).max(3650).optional(),
  reliabilityNotes: z.string().trim().max(2000).optional(),
});

function parseSupplier(formData: FormData) {
  return supplierSchema.safeParse({
    name: formData.get('name'),
    contactName: formData.get('contactName') || undefined,
    phone: formData.get('phone') || undefined,
    email: formData.get('email') || undefined,
    paymentTerms: formData.get('paymentTerms') || undefined,
    leadTimeDays: formData.get('leadTimeDays') || undefined,
    reliabilityNotes: formData.get('reliabilityNotes') || undefined,
  });
}

export async function createSupplierAction(formData: FormData) {
  const parsed = parseSupplier(formData);
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await createSupplier(db, user.id, {
    name: d.name,
    contactName: d.contactName ?? null,
    phone: d.phone ?? null,
    email: d.email ?? null,
    paymentTerms: d.paymentTerms ?? null,
    leadTimeDays: d.leadTimeDays ?? null,
    reliabilityNotes: d.reliabilityNotes ?? null,
  });
  revalidatePath('/admin/suppliers');
}

export async function updateSupplierAction(formData: FormData) {
  const supplierId = String(formData.get('supplierId') ?? '');
  if (!supplierId) return;
  const parsed = parseSupplier(formData);
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await updateSupplier(db, user.id, supplierId, {
    name: d.name,
    contactName: d.contactName ?? null,
    phone: d.phone ?? null,
    email: d.email ?? null,
    paymentTerms: d.paymentTerms ?? null,
    leadTimeDays: d.leadTimeDays ?? null,
    reliabilityNotes: d.reliabilityNotes ?? null,
  });
  revalidatePath(`/admin/suppliers/${supplierId}`);
  revalidatePath('/admin/suppliers');
}

const offerFields = {
  source: z.enum(['supplier', 'made_to_order', 'custom', 'consignment']),
  purchasePriceToman: z.coerce.number().int().min(0).max(999999999999).optional(),
  reportedAvailableQty: z.coerce.number().int().min(0).max(100000000).optional(),
  minPurchaseQty: z.coerce.number().int().min(1).max(100000000),
  leadTimeDays: z.coerce.number().int().min(0).max(3650).optional(),
  notes: z.string().trim().max(2000).optional(),
};

function parseOfferFields(formData: FormData) {
  return {
    source: formData.get('source'),
    purchasePriceToman: formData.get('purchasePriceToman') || undefined,
    reportedAvailableQty: formData.get('reportedAvailableQty') || undefined,
    minPurchaseQty: formData.get('minPurchaseQty'),
    leadTimeDays: formData.get('leadTimeDays') || undefined,
    notes: formData.get('notes') || undefined,
  };
}

const createOfferSchema = z.object({
  productId: z.uuid(),
  supplierId: z.uuid(),
  ...offerFields,
});

export async function createOfferAction(formData: FormData) {
  const parsed = createOfferSchema.safeParse({
    productId: formData.get('productId'),
    supplierId: formData.get('supplierId'),
    ...parseOfferFields(formData),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await createOffer(db, user.id, {
    productId: d.productId,
    supplierId: d.supplierId,
    source: d.source,
    purchasePriceToman: d.purchasePriceToman ?? null,
    reportedAvailableQty: d.reportedAvailableQty ?? null,
    minPurchaseQty: d.minPurchaseQty,
    leadTimeDays: d.leadTimeDays ?? null,
    notes: d.notes ?? null,
  });
  revalidatePath(`/admin/suppliers/${d.supplierId}`);
  revalidatePath(`/admin/products/${d.productId}`);
  revalidatePath('/admin/suppliers');
}

const updateOfferSchema = z.object({ offerId: z.uuid(), ...offerFields });

export async function updateOfferAction(formData: FormData) {
  const parsed = updateOfferSchema.safeParse({
    offerId: formData.get('offerId'),
    ...parseOfferFields(formData),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await updateOffer(db, user.id, d.offerId, {
    source: d.source,
    purchasePriceToman: d.purchasePriceToman ?? null,
    reportedAvailableQty: d.reportedAvailableQty ?? null,
    minPurchaseQty: d.minPurchaseQty,
    leadTimeDays: d.leadTimeDays ?? null,
    notes: d.notes ?? null,
  });
  revalidatePath('/admin/suppliers');
  revalidatePath('/admin/products');
}

const offerVerificationSchema = z.object({
  offerId: z.uuid(),
  supplierId: z.uuid().optional(),
  productId: z.uuid().optional(),
  decision: z.enum(['verified', 'rejected', 'pending']),
});

export async function setOfferVerificationAction(formData: FormData) {
  const parsed = offerVerificationSchema.safeParse({
    offerId: formData.get('offerId'),
    supplierId: formData.get('supplierId') || undefined,
    productId: formData.get('productId') || undefined,
    decision: formData.get('decision'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await setOfferVerification(db, user.id, parsed.data.offerId, parsed.data.decision);
  if (parsed.data.supplierId) revalidatePath(`/admin/suppliers/${parsed.data.supplierId}`);
  if (parsed.data.productId) revalidatePath(`/admin/products/${parsed.data.productId}`);
  revalidatePath('/admin/suppliers');
}

/* ------------------------------------------------------------ admin orders */

const ORDER_STATUSES = [
  'pending_payment',
  'supplier_verification',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
  'refunded',
] as const;

const adminOrderSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(ORDER_STATUSES),
  carrierFa: z.string().trim().max(120).optional(),
  trackingCode: z.string().trim().max(80).optional(),
});

export async function updateOrderAction(formData: FormData) {
  const parsed = adminOrderSchema.safeParse({
    orderId: formData.get('orderId'),
    status: formData.get('status'),
    carrierFa: formData.get('carrierFa') || undefined,
    trackingCode: formData.get('trackingCode') || undefined,
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await updateAdminOrder(db, user.id, d.orderId, {
    status: d.status,
    carrierFa: d.carrierFa ?? null,
    trackingCode: d.trackingCode ?? null,
  });
  revalidatePath(`/admin/orders/${d.orderId}`);
  revalidatePath('/admin/orders');
}

const manualPaymentSchema = z.object({
  orderId: z.uuid(),
  amountToman: z.coerce.number().int().min(1).max(999999999999),
  note: z.string().trim().max(200).optional(),
});

export async function recordManualPaymentAction(formData: FormData) {
  const parsed = manualPaymentSchema.safeParse({
    orderId: formData.get('orderId'),
    amountToman: formData.get('amountToman'),
    note: formData.get('note') || undefined,
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await recordManualPayment(db, user.id, d.orderId, {
    amountToman: d.amountToman,
    note: d.note ?? null,
  });
  revalidatePath(`/admin/orders/${d.orderId}`);
  revalidatePath('/admin/orders');
}

/* ------------------------------------------------------------ credit terms */

const creditTermsSchema = z.object({
  customerId: z.uuid(),
  creditLimitToman: z.coerce.number().int().min(0).max(999999999999).optional(),
  monthlyQuotaToman: z.coerce.number().int().min(0).max(999999999999).optional(),
  creditTermsFa: z.string().trim().max(2000).optional(),
});

export async function setCreditTermsAction(formData: FormData) {
  const parsed = creditTermsSchema.safeParse({
    customerId: formData.get('customerId'),
    creditLimitToman: formData.get('creditLimitToman') || undefined,
    monthlyQuotaToman: formData.get('monthlyQuotaToman') || undefined,
    creditTermsFa: formData.get('creditTermsFa') || undefined,
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const d = parsed.data;
  await setCustomerCreditTerms(db, user.id, d.customerId, {
    creditLimitToman: d.creditLimitToman ?? null,
    monthlyQuotaToman: d.monthlyQuotaToman ?? null,
    creditTermsFa: d.creditTermsFa ?? null,
  });
  revalidatePath(`/admin/customers/${d.customerId}`);
}

/* ---------------------------------------------------------- product media */

const mediaAddSchema = z.object({
  productId: z.string().uuid(),
  kind: z.enum(['image', 'macro', 'video']),
  url: z.string().trim().url().max(2000),
  altFa: z.string().trim().max(300).optional(),
  variantId: z.string().uuid().optional(),
  isCatalogHero: z.boolean().optional(),
});

export async function addMediaAction(formData: FormData) {
  const parsed = mediaAddSchema.safeParse({
    productId: formData.get('productId'),
    kind: formData.get('kind'),
    url: formData.get('url'),
    altFa: formData.get('altFa') || undefined,
    variantId: formData.get('variantId') || undefined,
    isCatalogHero: formData.get('isCatalogHero') === 'on',
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await addProductMedia(db, user.id, parsed.data.productId, {
    kind: parsed.data.kind,
    url: parsed.data.url,
    altFa: parsed.data.altFa ?? null,
    variantId: parsed.data.variantId ?? null,
    isCatalogHero: parsed.data.isCatalogHero ?? false,
  });
  revalidatePath(`/admin/products/${parsed.data.productId}`);
}

const mediaHeroSchema = z.object({
  mediaId: z.string().uuid(),
  on: z.enum(['true', 'false']),
});

export async function setMediaHeroAction(formData: FormData) {
  const parsed = mediaHeroSchema.safeParse({
    mediaId: formData.get('mediaId'),
    on: formData.get('on'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const row = await setMediaCatalogHero(db, user.id, parsed.data.mediaId, parsed.data.on === 'true');
  if (row) revalidatePath(`/admin/products/${row.productId}`);
}

const mediaVariantSchema = z.object({
  mediaId: z.string().uuid(),
  variantId: z.string().uuid().optional(),
});

export async function setMediaVariantAction(formData: FormData) {
  const parsed = mediaVariantSchema.safeParse({
    mediaId: formData.get('mediaId'),
    variantId: formData.get('variantId') || undefined,
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const row = await setMediaVariant(db, user.id, parsed.data.mediaId, parsed.data.variantId ?? null);
  if (row) revalidatePath(`/admin/products/${row.productId}`);
}

const mediaMoveSchema = z.object({
  mediaId: z.string().uuid(),
  direction: z.enum(['up', 'down']),
});

export async function moveMediaAction(formData: FormData) {
  const parsed = mediaMoveSchema.safeParse({
    mediaId: formData.get('mediaId'),
    direction: formData.get('direction'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const row = await moveProductMedia(db, user.id, parsed.data.mediaId, parsed.data.direction);
  if (row) revalidatePath(`/admin/products/${row.productId}`);
}

const catalogSettingsSchema = z.object({
  productId: z.string().uuid(),
  enabled: z.boolean(),
  template: z.enum(['classic']),
});

export async function updateCatalogSettingsAction(formData: FormData) {
  const parsed = catalogSettingsSchema.safeParse({
    productId: formData.get('productId'),
    enabled: formData.get('enabled') === 'on',
    template: formData.get('template') || 'classic',
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await updateCatalogSettings(db, user.id, parsed.data.productId, {
    enabled: parsed.data.enabled,
    template: parsed.data.template,
  });
  revalidatePath(`/admin/products/${parsed.data.productId}`);
}

const mediaDeleteSchema = z.object({ mediaId: z.string().uuid() });

export async function deleteMediaAction(formData: FormData) {
  const parsed = mediaDeleteSchema.safeParse({ mediaId: formData.get('mediaId') });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  const row = await deleteProductMedia(db, user.id, parsed.data.mediaId);
  if (row) revalidatePath(`/admin/products/${row.productId}`);
}

/* --------------------------------------------------------------- articles */

const articleAudienceSchema = z.object({
  articleId: z.string().uuid(),
  audience: z.enum(['all', 'b2c', 'b2b']),
});

export async function setArticleAudienceAction(formData: FormData) {
  const parsed = articleAudienceSchema.safeParse({
    articleId: formData.get('articleId'),
    audience: formData.get('audience'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await setArticleAudience(db, user.id, parsed.data.articleId, parsed.data.audience);
  revalidatePath('/admin/articles');
  revalidatePath('/blog');
}

const articleStatusSchema = z.object({
  articleId: z.string().uuid(),
  status: z.enum(['draft', 'published']),
});

export async function setArticleStatusAction(formData: FormData) {
  const parsed = articleStatusSchema.safeParse({
    articleId: formData.get('articleId'),
    status: formData.get('status'),
  });
  if (!parsed.success) return;
  const { db, user } = await requireAdmin();
  await setArticleStatus(db, user.id, parsed.data.articleId, parsed.data.status);
  revalidatePath('/admin/articles');
  revalidatePath('/blog');
}

/* ---------------------------------------------------- category management */

const categoryFormSchema = z.object({
  nameFa: z.string().trim().min(1, 'نام فارسی الزامی است.').max(120),
  nameEn: z.string().trim().max(120).optional(),
  slug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'نامک فقط حروف لاتین کوچک، عدد و خط تیره می‌تواند باشد.'),
  descriptionFa: z.string().trim().max(1000).optional(),
  parentId: z.string().uuid().optional(),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
  showInMenu: z.boolean().default(true),
  imageUrl: z.string().trim().max(2000).optional(),
  imageAltFa: z.string().trim().max(300).optional(),
  seoTitleFa: z.string().trim().max(300).optional(),
  seoDescFa: z.string().trim().max(500).optional(),
});

function parseCategoryForm(formData: FormData) {
  const imageUrl = String(formData.get('imageUrl') ?? '').trim();
  return categoryFormSchema.safeParse({
    nameFa: formData.get('nameFa'),
    nameEn: formData.get('nameEn') || undefined,
    slug: formData.get('slug'),
    descriptionFa: formData.get('descriptionFa') || undefined,
    parentId: formData.get('parentId') || undefined,
    sortOrder: formData.get('sortOrder') ?? 0,
    isActive: formData.get('isActive') === 'on',
    showInMenu: formData.get('showInMenu') === 'on',
    imageUrl: imageUrl || undefined,
    imageAltFa: formData.get('imageAltFa') || undefined,
    seoTitleFa: formData.get('seoTitleFa') || undefined,
    seoDescFa: formData.get('seoDescFa') || undefined,
  });
}

type CategoryFormData = z.infer<typeof categoryFormSchema>;

/** exactOptionalPropertyTypes-safe mapping: undefined optionals become null. */
function toCategoryInput(d: CategoryFormData) {
  return {
    nameFa: d.nameFa,
    nameEn: d.nameEn ?? null,
    slug: d.slug,
    descriptionFa: d.descriptionFa ?? null,
    parentId: d.parentId ?? null,
    sortOrder: d.sortOrder,
    isActive: d.isActive,
    showInMenu: d.showInMenu,
    imageUrl: d.imageUrl ?? null,
    imageAltFa: d.imageAltFa ?? null,
    seoTitleFa: d.seoTitleFa ?? null,
    seoDescFa: d.seoDescFa ?? null,
  };
}

function categoryRedirect(errorCode?: string): never {
  revalidatePath('/admin/categories');
  redirect(errorCode ? `/admin/categories?error=${errorCode}` : '/admin/categories?saved=1');
}

export async function createCategoryAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const parsed = parseCategoryForm(formData);
  if (!parsed.success) categoryRedirect('invalid');
  try {
    await createCategory(db, user.id, toCategoryInput(parsed.data));
  } catch (err) {
    if (err instanceof CategoryError) categoryRedirect(err.code);
    throw err;
  }
  categoryRedirect();
}

export async function updateCategoryAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const categoryId = String(formData.get('categoryId') ?? '');
  if (!categoryId) categoryRedirect('not_found');
  const parsed = parseCategoryForm(formData);
  if (!parsed.success) categoryRedirect('invalid');
  try {
    await updateCategory(db, user.id, categoryId, toCategoryInput(parsed.data));
  } catch (err) {
    if (err instanceof CategoryError) categoryRedirect(err.code);
    throw err;
  }
  categoryRedirect();
}

export async function setCategoryActiveAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const categoryId = String(formData.get('categoryId') ?? '');
  const isActive = String(formData.get('isActive') ?? '') === '1';
  if (!categoryId) categoryRedirect('not_found');
  try {
    await setCategoryActive(db, user.id, categoryId, isActive);
  } catch (err) {
    if (err instanceof CategoryError) categoryRedirect(err.code);
    throw err;
  }
  categoryRedirect();
}

export async function deleteCategoryAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const categoryId = String(formData.get('id') ?? '');
  if (!categoryId) categoryRedirect('not_found');
  try {
    await deleteCategory(db, user.id, categoryId);
  } catch (err) {
    if (err instanceof CategoryError) categoryRedirect(err.code);
    throw err;
  }
  categoryRedirect();
}

/* --------------------------------------------------- discount management */

const discountFormSchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, 'کد فقط می‌تواند شامل حروف لاتین، عدد، خط تیره و underscore باشد.'),
  kind: z.enum(['percent', 'fixed']),
  percent: z.coerce.number().int().min(1).max(100).optional(),
  amountToman: z.coerce.number().int().min(1).optional(),
  audience: z.enum(['', 'retail', 'wholesale']).default(''),
  activeFrom: z.string().optional(),
  activeUntil: z.string().optional(),
  minSubtotalToman: z.coerce.number().int().min(0).optional(),
  maxUses: z.coerce.number().int().min(1).optional(),
  maxUsesPerCustomer: z.coerce.number().int().min(1).optional(),
  noteFa: z.string().trim().max(500).optional(),
  isActive: z.boolean().default(true),
});

type DiscountFormData = z.infer<typeof discountFormSchema>;

/**
 * datetime-local values from the admin form are wall-clock in Asia/Tehran
 * (UTC+03:30 year-round since 2022) — pin the offset explicitly so the
 * stored instant is unambiguous regardless of server/browser timezone.
 */
function parseTehranDateTime(value: string | undefined): Date | null | 'invalid' {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
    ? new Date(`${value}:00+03:30`)
    : new Date(value);
  return Number.isNaN(d.getTime()) ? 'invalid' : d;
}

function parseDiscountForm(formData: FormData) {
  const get = (k: string) => {
    const v = formData.get(k);
    return v === null || String(v).trim() === '' ? undefined : String(v);
  };
  return discountFormSchema.safeParse({
    code: formData.get('code'),
    kind: formData.get('kind'),
    percent: get('percent'),
    amountToman: get('amountToman'),
    audience: get('audience') ?? '',
    activeFrom: get('activeFrom'),
    activeUntil: get('activeUntil'),
    minSubtotalToman: get('minSubtotalToman'),
    maxUses: get('maxUses'),
    maxUsesPerCustomer: get('maxUsesPerCustomer'),
    noteFa: get('noteFa'),
    isActive: formData.get('isActive') === 'on',
  });
}

function toDiscountInput(d: DiscountFormData) {
  const activeFrom = parseTehranDateTime(d.activeFrom);
  const activeUntil = parseTehranDateTime(d.activeUntil);
  if (activeFrom === 'invalid' || activeUntil === 'invalid') return null;
  return {
    code: d.code,
    kind: d.kind,
    percent: d.percent ?? null,
    amountToman: d.amountToman ?? null,
    audience: d.audience === '' ? null : d.audience,
    activeFrom,
    activeUntil,
    minSubtotalToman: d.minSubtotalToman ?? null,
    maxUses: d.maxUses ?? null,
    maxUsesPerCustomer: d.maxUsesPerCustomer ?? null,
    noteFa: d.noteFa ?? null,
    isActive: d.isActive,
  };
}

function discountRedirect(errorCode?: string): never {
  revalidatePath('/admin/discounts');
  redirect(errorCode ? `/admin/discounts?error=${errorCode}` : '/admin/discounts?saved=1');
}

export async function createDiscountAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const parsed = parseDiscountForm(formData);
  if (!parsed.success) discountRedirect('invalid');
  const input = toDiscountInput(parsed.data);
  if (!input) discountRedirect('invalid_dates');
  try {
    await createDiscount(db, user.id, input);
  } catch (err) {
    if (err instanceof DiscountError) discountRedirect(err.code);
    throw err;
  }
  discountRedirect();
}

export async function updateDiscountAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const discountId = String(formData.get('discountId') ?? '');
  if (!discountId) discountRedirect('not_found');
  const parsed = parseDiscountForm(formData);
  if (!parsed.success) discountRedirect('invalid');
  const input = toDiscountInput(parsed.data);
  if (!input) discountRedirect('invalid_dates');
  try {
    await updateDiscount(db, user.id, discountId, input);
  } catch (err) {
    if (err instanceof DiscountError) discountRedirect(err.code);
    throw err;
  }
  discountRedirect();
}

export async function setDiscountActiveAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const discountId = String(formData.get('discountId') ?? '');
  const isActive = String(formData.get('isActive') ?? '') === '1';
  if (!discountId) discountRedirect('not_found');
  try {
    await setDiscountActive(db, user.id, discountId, isActive);
  } catch (err) {
    if (err instanceof DiscountError) discountRedirect(err.code);
    throw err;
  }
  discountRedirect();
}

export async function deleteDiscountAction(formData: FormData) {
  const { db, user } = await requireAdmin();
  const discountId = String(formData.get('id') ?? '');
  if (!discountId) discountRedirect('not_found');
  try {
    await deleteDiscount(db, user.id, discountId);
  } catch (err) {
    if (err instanceof DiscountError) discountRedirect(err.code);
    throw err;
  }
  discountRedirect();
}
