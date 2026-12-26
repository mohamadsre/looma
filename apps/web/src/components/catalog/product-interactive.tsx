'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { ProductGallery } from './product-gallery';
import { PurchasePanel } from './purchase-panel';
import { CatalogPreview, type CatalogStaticData, type CatalogVariantLite } from './catalog-preview';
import { mediaForVariant, resolveCatalogHero, type CatalogMediaRow } from '@/modules/catalog/catalog-core';
import type { PriceTierLike } from '@/lib/pricing-core';
import type { SellingUnit } from '@/modules/catalog/types';

export type { CatalogVariantLite };

type PanelProps = {
  productId: string;
  slug: string;
  units: SellingUnit[];
  tiersByUnit: Partial<Record<SellingUnit, PriceTierLike[]>>;
  customerPrices?: Partial<Record<SellingUnit, number>>;
  moq: number;
  orderStep: number;
  unavailable: boolean;
  whatsappDigits: string | null;
  productNameFa: string;
  productSku: string;
  action: (formData: FormData) => void | Promise<void>;
};

type Props = {
  slug: string;
  media: CatalogMediaRow[];
  variants: CatalogVariantLite[];
  initialVariantId: string | null;
  panel: PanelProps;
  /** Static catalog data; null hides the catalog section entirely. */
  catalog: CatalogStaticData | null;
  /** Server-rendered product header (badges, title, availability, sellable). */
  infoSlot: ReactNode;
  /** Server-rendered blocks below the purchase panel (compare, favorite, wholesale). */
  belowPanelSlot: ReactNode;
  /** Server-rendered middle sections (tier tables, technical specs). */
  middleSlot: ReactNode;
};

/**
 * PDP interactive region (Phase I): one shared variant selection drives the
 * gallery, the purchase panel and the digital catalog preview/PDF below.
 * Server sections are passed through as slots so their rendering (and all
 * pricing/inventory logic) stays server-side and unchanged.
 */
export function ProductInteractive(props: Props) {
  const [variantId, setVariantId] = useState<string>(props.initialVariantId ?? '');
  const variant = props.variants.find((v) => v.id === variantId) ?? props.variants[0] ?? null;
  const selectedId = variant?.id ?? '';

  const galleryMedia = useMemo(
    () => mediaForVariant(props.media, selectedId || null),
    [props.media, selectedId],
  );
  const hero = useMemo(() => resolveCatalogHero(props.media, selectedId || null), [props.media, selectedId]);
  const thumbs = useMemo(
    () => galleryMedia.filter((m) => (m.kind === 'image' || m.kind === 'macro') && m.id !== hero?.id),
    [galleryMedia, hero],
  );

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery
          key={selectedId || 'shared'}
          media={galleryMedia.map((m) => ({ id: m.id, kind: m.kind, url: m.url, altFa: m.altFa }))}
        />

        <div>
          {props.infoSlot}

          {props.middleSlot}

          <div className="mt-7">
            <PurchasePanel {...props.panel} variants={props.variants} variantId={selectedId} onVariantChange={setVariantId} />
          </div>

          {props.belowPanelSlot}
        </div>
      </div>

      {props.catalog && (
        <CatalogPreview
          {...props.catalog}
          slug={props.slug}
          productNameFa={props.panel.productNameFa}
          sku={props.panel.productSku}
          variant={variant}
          variants={props.variants}
          onVariantChange={setVariantId}
          hero={hero}
          thumbs={thumbs}
        />
      )}
    </>
  );
}
