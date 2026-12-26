'use client';

import { useEffect, useState } from 'react';
import { loadCompare, toggleCompare, type CompareItem } from '@/lib/compare-store';
import { cn } from '@/lib/cn';

/** Add/remove this fabric from the compare tray (max 3). */
export function CompareToggle({
  product,
  className,
}: {
  product: CompareItem;
  className?: string;
}) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const sync = () => setActive(loadCompare().some((i) => i.id === product.id));
    sync();
    window.addEventListener('looma-compare-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('looma-compare-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, [product.id]);

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => {
        toggleCompare(product);
        setActive(loadCompare().some((i) => i.id === product.id));
      }}
      className={cn(
        'inline-flex h-9 items-center rounded-lg border px-3 text-xs font-bold transition-colors',
        active
          ? 'border-cypress bg-cypress text-ivory'
          : 'border-hairline bg-white text-charcoal hover:border-gold',
        className,
      )}
    >
      {active ? 'در مقایسه هست' : 'مقایسه'}
    </button>
  );
}
