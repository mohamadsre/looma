import { NextResponse } from 'next/server';
import { getDb } from '@/db/client';
import { getSessionUser } from '@/lib/auth';
import { isAdminRole, listAdminCustomers } from '@/modules/admin/service';
import { CUSTOMER_TYPE_LABELS_FA, WHOLESALE_STATUS_LABELS_FA, type CustomerType, type WholesaleStatus } from '@/modules/customers/types';

export const dynamic = 'force-dynamic';

/** CSV export of customers (admin roles only, server-enforced). */
export async function GET() {
  const db = await getDb();
  const user = await getSessionUser(db);
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!isAdminRole(user.role)) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  const rows = await listAdminCustomers(db, {});
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = ['نام', 'موبایل', 'نوع مشتری', 'وضعیت عمده', 'کسب‌وکار', 'شهر', 'تعداد سفارش', 'مجموع خرید (تومان)'];
  const lines = rows.map((r) =>
    [
      r.user?.name ?? '',
      r.user?.phone ?? '',
      CUSTOMER_TYPE_LABELS_FA[r.customer.type as CustomerType] ?? r.customer.type,
      WHOLESALE_STATUS_LABELS_FA[r.customer.wholesaleStatus as WholesaleStatus] ?? r.customer.wholesaleStatus,
      r.customer.businessName ?? '',
      r.customer.city ?? '',
      Number(r.ordersCount) || 0,
      Number(r.totalSpentToman) || 0,
    ].map(esc).join(','),
  );
  const csv = '﻿' + [header.map(esc).join(','), ...lines].join('\n');
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="looma-customers.csv"',
    },
  });
}
