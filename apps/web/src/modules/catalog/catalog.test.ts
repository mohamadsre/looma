import { describe, expect, it } from 'vitest';
import {
  catalogCacheKey,
  catalogCompleteness,
  catalogFileName,
  mediaForVariant,
  resolveCatalogHero,
  type CatalogMediaRow,
} from './catalog';

function media(partial: Partial<CatalogMediaRow>): CatalogMediaRow {
  return {
    id: 'm0',
    productId: 'p1',
    kind: 'image',
    url: 'https://cdn.example.com/a.jpg',
    altFa: null,
    sortOrder: 0,
    variantId: null,
    isCatalogHero: false,
    ...partial,
  } as CatalogMediaRow;
}

describe('mediaForVariant', () => {
  const all = [
    media({ id: 's2', sortOrder: 2 }),
    media({ id: 's1', sortOrder: 1 }),
    media({ id: 'v1', variantId: 'var1', sortOrder: 5 }),
    media({ id: 'v2', variantId: 'var1', sortOrder: 3 }),
    media({ id: 'other', variantId: 'var2', sortOrder: 0 }),
  ];

  it('null variant returns shared media ordered', () => {
    expect(mediaForVariant(all, null).map((m) => m.id)).toEqual(['s1', 's2']);
  });

  it('variant media first (ordered), then shared; other variants excluded', () => {
    expect(mediaForVariant(all, 'var1').map((m) => m.id)).toEqual(['v2', 'v1', 's1', 's2']);
  });
});

describe('resolveCatalogHero', () => {
  it('prefers flagged variant hero', () => {
    const hero = resolveCatalogHero(
      [
        media({ id: 'v-img', variantId: 'var1', sortOrder: 1 }),
        media({ id: 'v-hero', variantId: 'var1', isCatalogHero: true, sortOrder: 2 }),
        media({ id: 's-hero', isCatalogHero: true, sortOrder: 0 }),
      ],
      'var1',
    );
    expect(hero?.id).toBe('v-hero');
  });

  it('falls back to first variant image, then shared hero, then first shared image', () => {
    const pool = [
      media({ id: 's-img', sortOrder: 1 }),
      media({ id: 'v-img2', variantId: 'var1', sortOrder: 9 }),
      media({ id: 'v-img1', variantId: 'var1', sortOrder: 4 }),
    ];
    expect(resolveCatalogHero(pool, 'var1')?.id).toBe('v-img1');
    expect(resolveCatalogHero(pool, 'varX')?.id).toBe('s-img');
    expect(
      resolveCatalogHero([...pool, media({ id: 's-hero', isCatalogHero: true, sortOrder: 7 })], 'varX')?.id,
    ).toBe('s-hero');
  });

  it('ignores video/macro for hero and returns null when no image exists', () => {
    expect(resolveCatalogHero([media({ kind: 'video' }), media({ kind: 'macro' })], null)).toBeNull();
    expect(resolveCatalogHero([], null)).toBeNull();
  });
});

describe('catalogCompleteness', () => {
  it('complete with hero + composition + width', () => {
    expect(catalogCompleteness({ composition: 'پنبه', widthCm: 140, hero: media({}) }).complete).toBe(true);
  });

  it('lists each missing piece in Persian', () => {
    const c = catalogCompleteness({ composition: null, widthCm: null, hero: null });
    expect(c.complete).toBe(false);
    expect(c.missingFa).toEqual(['تصویر اصلی کاتالوگ', 'ترکیب الیاف', 'عرض پارچه']);
  });
});

describe('catalogFileName', () => {
  it('builds SKU + color token from suffix', () => {
    expect(catalogFileName('LM-1001', { skuSuffix: '-GRN', colorCode: null })).toBe('LOOMA-LM-1001-GRN.pdf');
  });

  it('falls back to colorCode, then ALL', () => {
    expect(catalogFileName('LM-1001', { skuSuffix: '', colorCode: 'olive' })).toBe('LOOMA-LM-1001-OLIVE.pdf');
    expect(catalogFileName('LM-1001', null)).toBe('LOOMA-LM-1001-ALL.pdf');
  });

  it('sanitizes unsafe characters', () => {
    expect(catalogFileName('LM 1001/x', { skuSuffix: '-کرم', colorCode: '#E8DFC8' })).toBe('LOOMA-LM-1001-x-ALL.pdf');
  });
});

describe('catalogCacheKey (content-addressed, SSOT)', () => {
  const product = {
    sku: 'LM-1001',
    slug: 'demo-fabric',
    nameFa: 'پارچه نمایشی',
    brandName: 'LOOMA',
    supplySourceType: 'looma_exclusive',
    composition: 'پلی‌استر ۷۰٪ / پنبه ۳۰٪',
    widthCm: 140,
    gsm: 420,
    weightGrams: 588,
    weaveType: 'بافت ساده',
    colorFa: 'کرم',
    colorCode: '#E8DFC8',
    pattern: 'ساده',
    texture: 'نرم',
    applicationFa: 'مبلمان',
    originCountry: 'ایران',
    careInstructionsFa: 'خشکشویی ملایم',
    sellingUnits: ['meter', 'roll'],
    techSpecs: { آبرفت: '۲٪', تراکم: 120 } as Record<string, string | number>,
  };
  const variant = { id: 'var1', nameFa: 'کرم استخوانی', colorCode: '#E8DFC8', skuSuffix: '-CRM' };
  const base = {
    product,
    categoryNameFa: 'پارچه مبلمان',
    variant,
    catalogTemplate: 'classic',
    media: [media({ id: 'a' }), media({ id: 'b', sortOrder: 1 })],
    siteSignature: 'https://looma.example|989120000000|https://instagram.example/looma',
  };

  it('is stable for identical content (media copy, techSpecs key order)', () => {
    expect(catalogCacheKey(base)).toBe(catalogCacheKey({ ...base, media: [...base.media] }));
    expect(
      catalogCacheKey({ ...base, product: { ...product, techSpecs: { تراکم: 120, آبرفت: '۲٪' } } }),
    ).toBe(catalogCacheKey(base));
  });

  it('changes when any rendered product field changes', () => {
    const k = catalogCacheKey(base);
    const changes: Array<Partial<typeof product>> = [
      { composition: 'پنبه ۱۰۰٪' },
      { widthCm: 150 },
      { gsm: 400 },
      { weightGrams: 600 },
      { weaveType: 'کجراه' },
      { colorFa: 'مشکی' },
      { colorCode: '#232323' },
      { pattern: 'چهارخانه' },
      { texture: 'زبر' },
      { applicationFa: 'پوشاک' },
      { originCountry: 'ترکیه' },
      { careInstructionsFa: 'شستشو با دست' },
      { brandName: 'برند دیگر' },
      { supplySourceType: 'official_rep' },
      { nameFa: 'نام دیگر' },
      { slug: 'other-slug' },
      { sellingUnits: ['meter'] },
      { techSpecs: { آبرفت: '۳٪' } },
    ];
    for (const c of changes) {
      expect(catalogCacheKey({ ...base, product: { ...product, ...c } })).not.toBe(k);
    }
  });

  it('changes when category, variant, template, site or media change', () => {
    const k = catalogCacheKey(base);
    expect(catalogCacheKey({ ...base, categoryNameFa: 'پارچه روپوش' })).not.toBe(k);
    expect(catalogCacheKey({ ...base, categoryNameFa: null })).not.toBe(k);
    expect(catalogCacheKey({ ...base, variant: { ...variant, nameFa: 'زیتونی' } })).not.toBe(k);
    expect(catalogCacheKey({ ...base, variant: { ...variant, colorCode: '#6B6F4E' } })).not.toBe(k);
    expect(catalogCacheKey({ ...base, variant: { ...variant, skuSuffix: '-ZTN' } })).not.toBe(k);
    expect(catalogCacheKey({ ...base, variant: null })).not.toBe(k);
    expect(catalogCacheKey({ ...base, catalogTemplate: 'minimal' })).not.toBe(k);
    expect(catalogCacheKey({ ...base, siteSignature: 'https://other.example||' })).not.toBe(k);
    expect(
      catalogCacheKey({ ...base, media: [media({ id: 'a' }), media({ id: 'b', sortOrder: 1, isCatalogHero: true })] }),
    ).not.toBe(k);
    expect(catalogCacheKey({ ...base, media: [media({ id: 'a' })] })).not.toBe(k);
    expect(
      catalogCacheKey({ ...base, media: [media({ id: 'a', url: '/changed.png' }), media({ id: 'b', sortOrder: 1 })] }),
    ).not.toBe(k);
  });
});
