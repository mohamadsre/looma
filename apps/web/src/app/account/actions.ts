'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { getSessionCustomer } from '@/lib/auth';
import { addAddress, deleteAddress, setDefaultAddress } from '@/modules/customers/service';
import { getOrderForCustomer } from '@/modules/orders/service';
import { ensureCurrentCart } from '@/app/cart/actions';
import { upsertCartItem } from '@/modules/cart/service';
import type { SellingUnit } from '@/modules/catalog/types';

const addressSchema = z.object({
  title: z.string().trim().max(60).optional(),
  province: z.string().trim().min(2),
  city: z.string().trim().min(2),
  postalCode: z.string().trim().max(20).optional(),
  line: z.string().trim().min(8),
  phone: z.string().trim().max(20).optional(),
  isDefault: z.string().optional(),
});

async function requireCustomer() {
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.user || !session.customer) redirect('/login?next=/account');
  return { db, customerId: session.customer.id };
}

export async function addAddressAction(formData: FormData) {
  const parsed = addressSchema.safeParse({
    title: formData.get('title') || undefined,
    province: formData.get('province'),
    city: formData.get('city'),
    postalCode: formData.get('postalCode') || undefined,
    line: formData.get('line'),
    phone: formData.get('phone') || undefined,
    isDefault: formData.get('isDefault') || undefined,
  });
  if (!parsed.success) redirect('/account/addresses?error=invalid');
  const { db, customerId } = await requireCustomer();
  await addAddress(db, customerId, {
    title: parsed.data.title ?? null,
    province: parsed.data.province,
    city: parsed.data.city,
    postalCode: parsed.data.postalCode ?? null,
    line: parsed.data.line,
    phone: parsed.data.phone ?? null,
    isDefault: parsed.data.isDefault === '1',
  });
  revalidatePath('/account/addresses');
  redirect('/account/addresses');
}

export async function deleteAddressAction(formData: FormData) {
  const id = String(formData.get('addressId') ?? '');
  if (!id) return;
  const { db, customerId } = await requireCustomer();
  await deleteAddress(db, customerId, id);
  revalidatePath('/account/addresses');
}

export async function setDefaultAddressAction(formData: FormData) {
  const id = String(formData.get('addressId') ?? '');
  if (!id) return;
  const { db, customerId } = await requireCustomer();
  await setDefaultAddress(db, customerId, id);
  revalidatePath('/account/addresses');
}

/** Re-add a previous order's items to the current cart (prices re-resolved server-side). */
export async function reorderAction(formData: FormData) {
  const orderId = String(formData.get('orderId') ?? '');
  if (!orderId) return;
  const { db, customerId } = await requireCustomer();
  const detail = await getOrderForCustomer(db, orderId, customerId);
  if (!detail) redirect('/account/orders');
  const { cart } = await ensureCurrentCart();
  for (const item of detail.items) {
    await upsertCartItem(db, cart.id, {
      productId: item.productId,
      variantId: item.variantId,
      unit: item.unit as SellingUnit,
      qty: item.qty,
    });
  }
  redirect('/cart');
}
