import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { addAddressAction, deleteAddressAction, setDefaultAddressAction } from '../actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { getSessionCustomer } from '@/lib/auth';
import { listAddresses } from '@/modules/customers/service';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal placeholder:text-stone/70 focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

export default async function AddressesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const db = await getDb();
  const session = await getSessionCustomer(db);
  if (!session?.customer) redirect('/login?next=/account/addresses');
  const addresses = await listAddresses(db, session.customer.id);

  return (
    <div className="space-y-8">
      <Heading as="h1">آدرس‌های من</Heading>
      {error === 'invalid' && (
        <p role="alert" className="rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          اطلاعات آدرس کامل نیست؛ همه فیلدهای ستاره‌دار را پر کنید.
        </p>
      )}

      {addresses.length === 0 ? (
        <Text tone="muted">هنوز آدرسی ثبت نشده است. آدرس اول را از فرم زیر اضافه کنید.</Text>
      ) : (
        <ul className="space-y-4">
          {addresses.map((a) => (
            <li key={a.id} className="rounded-xl border border-hairline bg-white p-5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-extrabold text-charcoal">{a.title || 'آدرس'}</p>
                {a.isDefault && <Badge tone="success">پیش‌فرض</Badge>}
              </div>
              <p className="mt-2 leading-8 text-charcoal">
                {a.province}، {a.city}، {a.line}
                {a.postalCode && <span className="text-stone"> · کد پستی <span className="font-mono ltr-id">{a.postalCode}</span></span>}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {!a.isDefault && (
                  <form action={setDefaultAddressAction}>
                    <input type="hidden" name="addressId" value={a.id} />
                    <Button type="submit" size="sm" variant="outline">
                      پیش‌فرض کن
                    </Button>
                  </form>
                )}
                <form action={deleteAddressAction}>
                  <input type="hidden" name="addressId" value={a.id} />
                  <Button type="submit" size="sm" variant="ghost" className="text-error">
                    حذف
                  </Button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form action={addAddressAction} className="rounded-xl border border-hairline bg-white p-6">
        <Heading as="h3">آدرس جدید</Heading>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="title" className={labelClass}>عنوان</label>
            <input id="title" name="title" placeholder="خانه / محل کار" className={inputClass} />
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>تلفن تحویل‌گیرنده</label>
            <input id="phone" name="phone" className={inputClass} />
          </div>
          <div>
            <label htmlFor="province" className={labelClass}>استان *</label>
            <input id="province" name="province" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="city" className={labelClass}>شهر *</label>
            <input id="city" name="city" required className={inputClass} />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="line" className={labelClass}>نشانی کامل *</label>
            <input id="line" name="line" required className={inputClass} />
          </div>
          <div>
            <label htmlFor="postalCode" className={labelClass}>کد پستی</label>
            <input id="postalCode" name="postalCode" inputMode="numeric" className={inputClass} />
          </div>
          <label className="flex items-end gap-2 pb-2 text-sm font-bold text-charcoal">
            <input type="checkbox" name="isDefault" value="1" className="h-5 w-5 rounded border-hairline accent-[#143632]" />
            آدرس پیش‌فرض باشد
          </label>
        </div>
        <div className="mt-6">
          <Button type="submit">ذخیره آدرس</Button>
        </div>
      </form>
    </div>
  );
}
