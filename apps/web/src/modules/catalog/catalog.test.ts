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

describe('catalogCacheKey', () => {
  const base = {
    sku: 'LM-1001',
    variantId: 'var1' as string | null,
    productUpdatedAt: new Date('2026-01-01T00:00:00Z'),
    catalogTemplate: 'classic',
    media: [media({ id: 'a' }), media({ id: 'b', sortOrder: 1 })],
  };

  it('is stable for identical inputs', () => {
    expect(catalogCacheKey(base)).toBe(catalogCacheKey({ ...base, media: [...base.media] }));
  });

  it('changes with media, hero flag, variant, template and product update', () => {
    const k = catalogCacheKey(base);
    expect(catalogCacheKey({ ...base, variantId: 'var2' })).not.toBe(k);
    expect(catalogCacheKey({ ...base, catalogTemplate: 'other' })).not.toBe(k);
    expect(catalogCacheKey({ ...base, productUpdatedAt: new Date('2026-01-02T00:00:00Z') })).not.toBe(k);
    expect(
      catalogCacheKey({ ...base, media: [media({ id: 'a' }), media({ id: 'b', sortOrder: 1, isCatalogHero: true })] }),
    ).not.toBe(k);
    expect(catalogCacheKey({ ...base, media: [media({ id: 'a' })] })).not.toBe(k);
  });
});
