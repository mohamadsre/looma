/**
 * Shipping methods. Prices are TEMPORARY development placeholders until
 * carrier contracts are signed — replace with contracted tariffs and make
 * them DB/config driven at launch (see Phase J runbook). Server-side only
 * source of truth for checkout totals.
 */
export type ShippingMethod = {
  id: string;
  labelFa: string;
  priceToman: number;
};

export const SHIPPING_METHODS: ShippingMethod[] = [
  { id: 'post', labelFa: 'پست پیشتاز (موقت)', priceToman: 45000 },
  { id: 'tipax', labelFa: 'تیپاکس (موقت)', priceToman: 68000 },
  { id: 'pickup', labelFa: 'تحویل از انبار لوما', priceToman: 0 },
];

export function getShippingMethod(id: string): ShippingMethod | null {
  return SHIPPING_METHODS.find((m) => m.id === id) ?? null;
}
