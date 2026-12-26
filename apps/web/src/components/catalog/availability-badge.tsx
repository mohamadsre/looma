import { Badge, type BadgeTone } from '@/components/ui/badge';
import { AVAILABILITY_LABELS_FA } from '@/modules/inventory/types';
import type { DerivedAvailability } from '@/modules/inventory/service';

const TONE_BY_STATUS: Record<DerivedAvailability['status'], BadgeTone> = {
  available: 'success',
  limited: 'warning',
  supplier_confirmation: 'demo',
  made_to_order: 'neutral',
  unavailable: 'error',
};

const EXPLANATION_FA: Record<DerivedAvailability['explanationKey'], string> = {
  in_stock: 'موجود در انبار لوما و آماده ارسال',
  low_stock: 'موجودی انبار کم است؛ موجودی پیش از ارسال نهایی بازبینی می‌شود',
  supplier_confirmation:
    'موجودی از تأمین‌کننده است؛ پس از ثبت سفارش، موجودی و قیمت نهایی تأیید می‌شود',
  made_to_order: 'سفارشی‌ساز؛ پس از تأیید تأمین‌کننده تأمین می‌شود',
  unavailable: 'در حال حاضر موجود نیست؛ موجودی قطعی ثبت نشده است',
};

export function AvailabilityBadge({ availability }: { availability: DerivedAvailability }) {
  return <Badge tone={TONE_BY_STATUS[availability.status]}>{AVAILABILITY_LABELS_FA[availability.status]}</Badge>;
}

export function AvailabilityExplanation({
  availability,
  unitLabelFa,
}: {
  availability: DerivedAvailability;
  unitLabelFa?: string;
}) {
  return (
    <p className="text-sm leading-7 text-stone">
      {EXPLANATION_FA[availability.explanationKey]}
      {availability.physicalQty != null && (
        <span className="font-bold text-charcoal"> — موجودی تأییدشده: {availability.physicalQty} {unitLabelFa ?? 'متر'}</span>
      )}
    </p>
  );
}
