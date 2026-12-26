import Link from 'next/link';
import { getDb } from '@/db/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heading, Text } from '@/components/ui/typography';
import { formatNumber } from '@/lib/format';
import {
  listAdminCategories,
  type AdminCategoryRow,
} from '@/modules/admin/service';
import { descendantIds, groupCategories } from '@/modules/catalog/service';
import {
  createCategoryAction,
  updateCategoryAction,
  setCategoryActiveAction,
  deleteCategoryAction,
} from '../actions';
import { ConfirmButton } from './confirm-button';

export const dynamic = 'force-dynamic';

const inputClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';
const checkboxClass =
  'h-5 w-5 rounded border-hairline accent-[#143632] focus:outline-none focus:ring-2 focus:ring-gold';

const ERROR_MESSAGES: Record<string, string> = {
  invalid: 'داده‌های فرم معتبر نیست؛ موارد ستاره‌دار را بررسی کنید.',
  slug_taken: 'این نامک قبلاً استفاده شده است؛ نامک دیگری انتخاب کنید.',
  invalid_slug: 'نامک فقط می‌تواند شامل حروف لاتین کوچک، عدد و خط تیره باشد.',
  invalid_parent: 'دستهٔ والد انتخاب‌شده معتبر نیست.',
  cycle_detected: 'این انتخاب باعث چرخه در ساختار دسته‌ها می‌شود؛ والد دیگری انتخاب کنید.',
  has_products:
    'این دسته محصول دارد و قابل حذف نیست؛ ابتدا محصولات را به دستهٔ دیگری منتقل کنید یا دسته را غیرفعال کنید.',
  has_children: 'این دسته زیر‌دسته دارد؛ ابتدا زیر‌دسته‌ها را منتقل یا حذف کنید.',
  not_found: 'دسته یافت نشد.',
};

type Row = AdminCategoryRow;

function CategoryRow({
  cat,
  depth,
  parentNameFa,
}: {
  cat: Row;
  depth: number;
  parentNameFa?: string;
}) {
  const canDelete = cat.directProductCount === 0 && cat.directChildCount === 0;
  return (
    <tr className="border-t border-hairline align-middle">
      <td className="py-3 pe-3">
        <div style={{ paddingInlineStart: `${depth * 22}px` }} className="flex items-center gap-2">
          {depth > 0 && <span aria-hidden className="text-stone">└</span>}
          <span className="font-bold text-charcoal">{cat.nameFa}</span>
          {parentNameFa && <span className="text-xs text-stone">زیرمجموعهٔ {parentNameFa}</span>}
        </div>
        <div className="mt-0.5 font-mono text-xs text-stone" dir="ltr">
          /shop/{cat.slug}
        </div>
      </td>
      <td className="py-3 pe-3">
        <Badge tone={cat.isActive ? 'success' : 'demo'}>
          {cat.isActive ? 'فعال' : 'غیرفعال'}
        </Badge>{' '}
        <Badge tone={cat.showInMenu ? 'success' : 'demo'}>
          {cat.showInMenu ? 'در منو' : 'خارج از منو'}
        </Badge>
      </td>
      <td className="py-3 pe-3 text-sm text-charcoal">
        {formatNumber(cat.directProductCount)} محصول
        {cat.directChildCount > 0 && (
          <span className="text-stone"> · {formatNumber(cat.directChildCount)} زیر‌دسته</span>
        )}
      </td>
      <td className="py-3 pe-3 text-sm text-stone">{formatNumber(cat.sortOrder)}</td>
      <td className="py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/categories?edit=${cat.id}`}
            className="text-sm font-bold text-cypress underline underline-offset-4"
          >
            ویرایش
          </Link>
          <Link
            href={`/admin/categories?new=${cat.id}`}
            className="text-sm font-bold text-cypress underline underline-offset-4"
          >
            زیر‌دستهٔ جدید
          </Link>
          <form action={setCategoryActiveAction}>
            <input type="hidden" name="categoryId" value={cat.id} />
            <input type="hidden" name="isActive" value={cat.isActive ? '0' : '1'} />
            <button
              type="submit"
              className="text-sm font-bold text-charcoal underline underline-offset-4"
            >
              {cat.isActive ? 'غیرفعال‌کردن' : 'فعال‌کردن'}
            </button>
          </form>
          <form action={deleteCategoryAction}>
            <input type="hidden" name="id" value={cat.id} />
            <ConfirmButton
              message={`دستهٔ «${cat.nameFa}» حذف شود؟ این عمل قابل بازگشت نیست.`}
              className={
                canDelete
                  ? 'text-sm font-bold text-error underline underline-offset-4'
                  : 'text-sm font-bold text-stone line-through'
              }
            >
              حذف
            </ConfirmButton>
          </form>
        </div>
      </td>
    </tr>
  );
}

function CategoryForm({
  mode,
  initial,
  parentOptions,
  defaultParentId,
}: {
  mode: 'create' | 'edit';
  initial?: Row;
  /** all categories except self/descendants (for edit) */
  parentOptions: Row[];
  defaultParentId?: string;
}) {
  const checkbox = (
    name: string,
    label: string,
    defaultChecked: boolean,
  ) => (
    <label className="flex items-center gap-2 text-sm font-bold text-charcoal">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className={checkboxClass} />
      {label}
    </label>
  );

  return (
    <form
      action={mode === 'create' ? createCategoryAction : updateCategoryAction}
      className="mt-4 grid gap-4 rounded-xl border border-hairline bg-white p-6 sm:grid-cols-2"
    >
      {mode === 'edit' && initial && (
        <input type="hidden" name="categoryId" value={initial.id} />
      )}
      <div>
        <label htmlFor="nameFa" className={labelClass}>نام فارسی *</label>
        <input id="nameFa" name="nameFa" required defaultValue={initial?.nameFa ?? ''} className={inputClass} />
      </div>
      <div>
        <label htmlFor="nameEn" className={labelClass}>نام انگلیسی</label>
        <input id="nameEn" name="nameEn" dir="ltr" defaultValue={initial?.nameEn ?? ''} className={inputClass} />
      </div>
      <div>
        <label htmlFor="slug" className={labelClass}>نامک (Slug) *</label>
        <input
          id="slug"
          name="slug"
          required
          dir="ltr"
          placeholder="scarf-shawl"
          defaultValue={initial?.slug ?? ''}
          className={inputClass}
        />
        <p className="mt-1 text-xs leading-6 text-stone">فقط حروف لاتین کوچک، عدد و خط تیره؛ باید یکتا باشد.</p>
      </div>
      <div>
        <label htmlFor="parentId" className={labelClass}>دستهٔ والد</label>
        <select
          id="parentId"
          name="parentId"
          defaultValue={initial?.parentId ?? defaultParentId ?? ''}
          className={inputClass}
        >
          <option value="">— بدون والد (دستهٔ اصلی) —</option>
          {parentOptions.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nameFa} ({c.slug})
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="descriptionFa" className={labelClass}>توضیحات</label>
        <textarea
          id="descriptionFa"
          name="descriptionFa"
          rows={2}
          defaultValue={initial?.descriptionFa ?? ''}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="imageUrl" className={labelClass}>آدرس تصویر دسته</label>
        <input id="imageUrl" name="imageUrl" dir="ltr" defaultValue={initial?.imageUrl ?? ''} placeholder="https://…" className={inputClass} />
      </div>
      <div>
        <label htmlFor="imageAltFa" className={labelClass}>متن جایگزین تصویر</label>
        <input id="imageAltFa" name="imageAltFa" defaultValue={initial?.imageAltFa ?? ''} className={inputClass} />
      </div>
      <div>
        <label htmlFor="sortOrder" className={labelClass}>ترتیب نمایش</label>
        <input
          id="sortOrder"
          name="sortOrder"
          type="number"
          min={0}
          max={9999}
          dir="ltr"
          defaultValue={initial?.sortOrder ?? 0}
          className={inputClass}
        />
      </div>
      <div className="flex flex-wrap items-center gap-5">
        {checkbox('isActive', 'فعال', initial?.isActive ?? true)}
        {checkbox('showInMenu', 'نمایش در منوی اصلی', initial?.showInMenu ?? true)}
      </div>
      <div>
        <label htmlFor="seoTitleFa" className={labelClass}>عنوان سئو</label>
        <input id="seoTitleFa" name="seoTitleFa" defaultValue={initial?.seoTitleFa ?? ''} className={inputClass} />
      </div>
      <div>
        <label htmlFor="seoDescFa" className={labelClass}>توضیحات سئو</label>
        <input id="seoDescFa" name="seoDescFa" defaultValue={initial?.seoDescFa ?? ''} className={inputClass} />
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button type="submit" size="lg">
          {mode === 'create' ? 'ایجاد دسته' : 'ذخیره تغییرات'}
        </Button>
        <Link href="/admin/categories" className="text-sm font-bold text-stone underline underline-offset-4">
          انصراف
        </Link>
      </div>
    </form>
  );
}

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    edit?: string;
    new?: string;
    error?: string;
    saved?: string;
  }>;
}) {
  const params = await searchParams;
  const db = await getDb();
  const all = await listAdminCategories(db);

  const q = (params.q ?? '').trim();
  const statusFilter = params.status ?? '';
  const byId = new Map(all.map((c) => [c.id, c]));

  let rows: (Row & { depth: number })[] = [];
  const isFiltered = q.length > 0 || statusFilter === 'active' || statusFilter === 'inactive';
  if (isFiltered) {
    rows = all
      .filter((c) => {
        if (statusFilter === 'active' && !c.isActive) return false;
        if (statusFilter === 'inactive' && c.isActive) return false;
        if (q && !(c.nameFa.includes(q) || c.slug.includes(q))) return false;
        return true;
      })
      .map((c) => ({ ...c, depth: 0 }));
  } else {
    const byParent = groupCategories(all);
    const walk = (parentId: string | null, depth: number) => {
      for (const c of byParent.get(parentId) ?? []) {
        rows.push({ ...c, depth });
        walk(c.id, depth + 1);
      }
    };
    walk(null, 0);
    // Orphans whose parent row is missing still listed (defensive).
    const seen = new Set(rows.map((r) => r.id));
    for (const c of all) if (!seen.has(c.id)) rows.push({ ...c, depth: 0 });
  }

  const editing = params.edit ? byId.get(params.edit) : undefined;
  const creatingParentId = params.new ?? undefined;
  const creating = params.new !== undefined;
  const formParentOptions = editing
    ? all.filter((c) => !new Set([editing.id, ...descendantIds(all, editing.id)]).has(c.id))
    : all;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Heading as="h2">دسته‌بندی‌ها</Heading>
          <Text tone="muted" className="mt-1 text-sm leading-7">
            ساختار درختی فروشگاه؛ غیرفعال‌کردن یک دسته، محصولات و سفارش‌های آن را حذف نمی‌کند، فقط از فروشگاه پنهانش می‌کند.
          </Text>
        </div>
        <Button href="/admin/categories?new=" size="lg">
          دستهٔ اصلی جدید
        </Button>
      </div>

      {params.error && (
        <p role="alert" className="mt-4 rounded-lg border border-error/40 bg-error/10 px-4 py-3 text-sm font-bold text-error">
          {ERROR_MESSAGES[params.error] ?? 'عملیات دسته‌بندی انجام نشد.'}
        </p>
      )}
      {params.saved && (
        <p role="status" className="mt-4 rounded-lg border border-hairline bg-white px-4 py-3 text-sm font-bold text-cypress">
          تغییرات دسته‌بندی ذخیره شد.
        </p>
      )}

      {(editing || creating) && (
        <section aria-label={editing ? 'ویرایش دسته' : 'دستهٔ جدید'} className="mt-6">
          <Heading as="h3">{editing ? `ویرایش: ${editing.nameFa}` : 'ایجاد دستهٔ جدید'}</Heading>
          <CategoryForm
            mode={editing ? 'edit' : 'create'}
            initial={editing}
            parentOptions={formParentOptions}
            defaultParentId={creatingParentId}
          />
        </section>
      )}

      <form action="/admin/categories" method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="q" className={labelClass}>جست‌وجو</label>
          <input id="q" name="q" defaultValue={q} placeholder="نام یا نامک…" className={inputClass} />
        </div>
        <div>
          <label htmlFor="status" className={labelClass}>وضعیت</label>
          <select id="status" name="status" defaultValue={statusFilter} className={inputClass}>
            <option value="">همه</option>
            <option value="active">فقط فعال</option>
            <option value="inactive">فقط غیرفعال</option>
          </select>
        </div>
        <Button type="submit" variant="outline">اعمال فیلتر</Button>
        {isFiltered && (
          <Link href="/admin/categories" className="text-sm font-bold text-cypress underline underline-offset-4">
            نمایش درختی کامل
          </Link>
        )}
      </form>

      <div className="mt-6 overflow-x-auto rounded-xl border border-hairline bg-white">
        <table className="w-full min-w-[720px] text-start">
          <thead>
            <tr className="text-sm text-stone">
              <th className="py-3 pe-3 font-bold">دسته</th>
              <th className="py-3 pe-3 font-bold">وضعیت</th>
              <th className="py-3 pe-3 font-bold">محصولات</th>
              <th className="py-3 pe-3 font-bold">ترتیب</th>
              <th className="py-3 font-bold">عملیات</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <CategoryRow
                key={c.id}
                cat={c}
                depth={c.depth}
                parentNameFa={isFiltered && c.parentId ? byId.get(c.parentId)?.nameFa : undefined}
              />
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-sm text-stone">
                  دسته‌ای یافت نشد.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
