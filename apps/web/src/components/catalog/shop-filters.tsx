import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { SELLING_UNIT_LABELS_FA, type SellingUnit } from '@/modules/catalog/types';
import { AVAILABILITY_LABELS_FA } from '@/modules/inventory/types';

export type ShopFilterParams = {
  q?: string;
  category?: string;
  composition?: string;
  width?: string;
  color?: string;
  pattern?: string;
  size?: string;
  season?: string;
  price?: string;
  availability?: string;
  unit?: string;
  sample?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: string;
};

/** Facet values fed by real DB data; empty facets are hidden by the UI. */
export type ShopFilterFacets = {
  compositions: string[];
  colors: string[];
  patterns: string[];
  widths?: number[];
  sizes?: string[];
  seasons?: string[];
  priceBuckets?: { key: string; label: string }[];
  productTypes?: { slug: string; nameFa: string }[];
};

const selectClass =
  'h-11 w-full rounded-lg border border-hairline bg-white px-3 text-sm text-charcoal focus:border-gold focus:outline-none';
const labelClass = 'mb-1.5 block text-sm font-bold text-charcoal';

function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value?: string;
  options: { value: string; label: string }[];
}) {
  return (
    <div>
      <label htmlFor={`filter-${name}`} className={labelClass}>
        {label}
      </label>
      <select id={`filter-${name}`} name={name} defaultValue={value ?? ''} className={selectClass}>
        <option value="">همه</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Combinable catalog filters (GET form, server-side). Rendered on both
 * desktop sidebar and mobile (stacked) — same params, no JS required.
 */
export function ShopFilters({
  action,
  params,
  facets,
}: {
  action: string;
  params: ShopFilterParams;
  facets: ShopFilterFacets;
}) {
  return (
    <form action={action} method="get" className="rounded-xl border border-hairline bg-white p-5">
      <h2 className="mb-4 flex items-center gap-3 font-extrabold text-charcoal">
        <span aria-hidden="true" className="inline-block h-px w-6 bg-gold" />
        فیلترها
      </h2>

      <div className="space-y-4">
        <div>
          <label htmlFor="filter-q" className={labelClass}>
            جستجو در نام یا کد کالا
          </label>
          <input
            id="filter-q"
            name="q"
            type="search"
            defaultValue={params.q ?? ''}
            placeholder="مثلاً لینن یا LM-AP"
            className={cn(selectClass, 'placeholder:text-stone/70')}
          />
        </div>

        {(facets.productTypes?.length ?? 0) > 0 && (
          <FilterSelect
            label="نوع محصول"
            name="category"
            value={params.category}
            options={(facets.productTypes ?? []).map((t) => ({ value: t.slug, label: t.nameFa }))}
          />
        )}
        {facets.compositions.length > 0 && (
          <FilterSelect
            label="جنس پارچه"
            name="composition"
            value={params.composition}
            options={facets.compositions.map((v) => ({ value: v, label: v }))}
          />
        )}
        {facets.colors.length > 0 && (
          <FilterSelect
            label="رنگ"
            name="color"
            value={params.color}
            options={facets.colors.map((v) => ({ value: v, label: v }))}
          />
        )}
        {(facets.widths?.length ?? 0) > 0 && (
          <FilterSelect
            label="عرض پارچه (سانتی‌متر)"
            name="width"
            value={params.width}
            options={(facets.widths ?? []).map((v) => ({ value: String(v), label: `${v.toLocaleString('fa-IR')} سانتی‌متر` }))}
          />
        )}
        {facets.patterns.length > 0 && (
          <FilterSelect
            label="طرح"
            name="pattern"
            value={params.pattern}
            options={facets.patterns.map((v) => ({ value: v, label: v }))}
          />
        )}
        {(facets.sizes?.length ?? 0) > 0 && (
          <FilterSelect
            label="ابعاد و قواره"
            name="size"
            value={params.size}
            options={(facets.sizes ?? []).map((v) => ({ value: v, label: v }))}
          />
        )}
        {(facets.seasons?.length ?? 0) > 0 && (
          <FilterSelect
            label="فصل استفاده"
            name="season"
            value={params.season}
            options={(facets.seasons ?? []).map((v) => ({ value: v, label: v }))}
          />
        )}
        <FilterSelect
          label="وضعیت موجودی"
          name="availability"
          value={params.availability}
          options={Object.entries(AVAILABILITY_LABELS_FA).map(([value, label]) => ({ value, label }))}
        />
        <FilterSelect
          label="واحد فروش"
          name="unit"
          value={params.unit}
          options={(Object.keys(SELLING_UNIT_LABELS_FA) as SellingUnit[]).map((u) => ({
            value: u,
            label: SELLING_UNIT_LABELS_FA[u],
          }))}
        />

        {(facets.priceBuckets?.length ?? 0) > 0 && (
          <FilterSelect
            label="محدوده قیمت"
            name="price"
            value={params.price}
            options={(facets.priceBuckets ?? []).map((b) => ({ value: b.key, label: b.label }))}
          />
        )}

        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-bold text-charcoal">
          <input
            type="checkbox"
            name="sample"
            value="1"
            defaultChecked={params.sample === '1'}
            className="h-5 w-5 rounded border-hairline accent-[#143632]"
          />
          فقط نمونه‌دار
        </label>

        <div>
          <label htmlFor="filter-sort" className={labelClass}>
            مرتب‌سازی
          </label>
          <select id="filter-sort" name="sort" defaultValue={params.sort ?? 'newest'} className={selectClass}>
            <option value="newest">جدیدترین</option>
            <option value="priceAsc">قیمت: کم به زیاد</option>
            <option value="priceDesc">قیمت: زیاد به کم</option>
            <option value="nameFa">نام</option>
          </select>
        </div>

        <div className="flex gap-2 pt-1">
          <Button type="submit" className="flex-1">
            اعمال فیلتر
          </Button>
          <Button href={action} variant="outline">
            پاک‌کردن
          </Button>
        </div>
      </div>
    </form>
  );
}
