'use server';

import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { addresses } from '@/db/schema';
import { and } from 'drizzle-orm';
import { getSessionCustomer } from '@/lib/auth';
import { getShippingMethod } from '@/lib/shipping';
import { ensureCurrentCart } from '@/app/cart/actions';
import { audienceForCustomer, createCustomerProfile } from '@/modules/customers/service';
import { createOrderFromCart, OrderError, type AddressSnapshot } from '@/modules/orders/service';

const placeSchema = z.object({
  addressId: z.string().optional(),
  province: z.string().trim().max(60).optional(),
  city: z.string().trim().max(60).optional(),
  line: z.string().trim().max(300).optional(),
  postalCode: z.string().trim().max(20).optional(),
  phone: z.string().trim().max(20).optional(),
  shippingMethodId: z.string().min(1),
  discountCode: z.string().trim().max(40).optional(),
  idempotencyKey: z.string().trim().max(80).optional(),
  customerNote: z.string().trim().max(500).optional(),
});

/**
 * Places an order. EVERYTHING is re-validated and re-priced on the server;
 * client-sent totals are ignored. Payment remains a disabled record until
 * a real gateway is configured and tested.
 */
export async function placeOrderAction(formData: FormData) {
  const parsed = placeSchema.safeParse({
    addressId: formData.get('addressId') || undefined,
    province: formData.get('province') || undefined,
    city: formData.get('city') || undefined,
    line: formData.get('line') || undefined,
    postalCode: formData.get('postalCode') || undefined,
    phone: formData.get('phone') || undefined,
    shippingMethodId: formData.get('shippingMethodId'),
    discountCode: formData.get('discountCode') || undefined,
    idempotencyKey: formData.get('idempotencyKey') || undefined,
    customerNote: formData.get('customerNote') || undefined,
  });
  if (!parsed.success) redirect('/checkout?error=invalid');

  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.user) redirect('/login?next=/checkout');
  const customer = session.customer ?? (await createCustomerProfile(db, session.user.id));
  const audience = audienceForCustomer(customer);

  // Resolve delivery address snapshot (ownership-checked).
  let snapshot: AddressSnapshot;
  if (parsed.data.addressId) {
    const [row] = await db
      .select()
      .from(addresses)
      .where(and(eq(addresses.id, parsed.data.addressId), eq(addresses.customerId, customer.id)))
      .limit(1);
    if (!row) redirect('/checkout?error=address');
    snapshot = {
      title: row.title,
      province: row.province,
      city: row.city,
      postalCode: row.postalCode,
      line: row.line,
      phone: row.phone,
    };
  } else {
    const { province, city, line } = parsed.data;
    if (!province || province.length < 2 || !city || city.length < 2 || !line || line.length < 8) {
      redirect('/checkout?error=address');
    }
    snapshot = {
      province: province as string,
      city: city as string,
      line: line as string,
      postalCode: parsed.data.postalCode ?? null,
      phone: parsed.data.phone ?? null,
    };
  }

  const shipping = getShippingMethod(parsed.data.shippingMethodId);
  if (!shipping) redirect('/checkout?error=shipping');

  const { cart } = await ensureCurrentCart();

  let orderId: string;
  try {
    orderId = await createOrderFromCart(db, {
      customerId: customer.id,
      userId: session.user.id,
      cartId: cart.id,
      audience,
      address: snapshot,
      shippingMethodId: shipping.id,
      shippingToman: shipping.priceToman,
      discountCode: parsed.data.discountCode?.toUpperCase(),
      customerNote: parsed.data.customerNote,
      idempotencyKey: parsed.data.idempotencyKey || undefined,
    });
  } catch (err) {
    if (err instanceof OrderError) redirect(`/checkout?error=${err.code}`);
    // NEXT_REDIRECT thrown by redirect() above must propagate untouched.
    if (err && typeof err === 'object' && 'digest' in err && String((err as { digest?: unknown }).digest).startsWith('NEXT_REDIRECT')) {
      throw err;
    }
    console.error('[checkout] unexpected error:', err);
    redirect('/checkout?error=failed');
  }
  redirect(`/account/orders/${orderId}?created=1`);
}
