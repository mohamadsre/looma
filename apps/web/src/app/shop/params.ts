import type { CatalogFilters } from '@/modules/catalog/service';
import type { SellingUnit } from '@/modules/catalog/types';
import type { ShopFilterParams } from '@/components/catalog/shop-filters';

type Raw = Record<string, string | string[] | undefined>;

const SORTS: NonNullable<CatalogFilters['sort']>[] = ['newest', 'priceAsc', 'priceDesc', 'nameFa'];
const UNITS: SellingUnit[] = ['meter', 'roll', 'piece', 'sample'];

function str(raw: Raw, key: string): string | undefined {
  const v = raw[key];
  const value = Array.isArray(v) ? v[0] : v;
  return value && value.length > 0 ? value : undefined;
}

function intOrNull(value: string | undefined): number | null {
  if (!value) return null;
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null;
}

/** Parse + validate shop query params into catalog filters (server-side). */
export function parseShopParams(raw: Raw): {
  filters: CatalogFilters;
  params: ShopFilterParams & { page?: string };
} {
  const sortRaw = str(raw, 'sort');
  const unitRaw = str(raw, 'unit');
  const sort = SORTS.includes(sortRaw as never) ? (sortRaw as CatalogFilters['sort']) : 'newest';
  const unit = UNITS.includes(unitRaw as SellingUnit) ? (unitRaw as SellingUnit) : null;
  const page = Math.max(1, Number(str(raw, 'page') ?? '1') || 1);

  const params: ShopFilterParams & { page?: string } = {
    q: str(raw, 'q'),
    composition: str(raw, 'composition'),
    width: str(raw, 'width'),
    color: str(raw, 'color'),
    pattern: str(raw, 'pattern'),
    availability: str(raw, 'availability'),
    unit: unit ?? undefined,
    sample: str(raw, 'sample'),
    minPrice: str(raw, 'minPrice'),
    maxPrice: str(raw, 'maxPrice'),
    sort,
    page: String(page),
  };

  return {
    params,
    filters: {
      query: params.q ?? undefined,
      composition: params.composition ?? undefined,
      widthCm: intOrNull(params.width),
      colorFa: params.color ?? undefined,
      pattern: params.pattern ?? undefined,
      availability: params.availability ?? undefined,
      unit,
      sampleOnly: params.sample === '1',
      minPriceToman: intOrNull(params.minPrice),
      maxPriceToman: intOrNull(params.maxPrice),
      sort,
      page,
    },
  };
}
