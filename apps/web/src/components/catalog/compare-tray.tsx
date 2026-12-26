'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { clearCompare, loadCompare, type CompareItem } from '@/lib/compare-store';

/** Floating compare tray (mounted once in root layout). */
export function CompareTray() {
  const [items, setItems] = useState<CompareItem[]>([]);

  useEffect(() => {
    const sync = () => setItems(loadCompare());
    sync();
    window.addEventListener('looma-compare-changed', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('looma-compare-changed', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  if (items.length === 0) return null;
  const ids = items.map((i) => i.id).join(',');

  return (
    <div
      role="region"
      aria-label="سینی مقایسه"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-hairline bg-white/95 shadow-[0_-4px_24px_rgba(20,54,50,0.12)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <span className="text-sm font-extrabold text-charcoal">مقایسه پارچه‌ها ({items.length.toLocaleString('fa-IR')})</span>
        <span className="flex flex-wrap gap-1.5">
          {items.map((i) => (
            <span key={i.id} className="rounded-full bg-ivory px-3 py-1 text-xs font-bold text-charcoal">
              {i.nameFa}
            </span>
          ))}
        </span>
        <span className="ms-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => clearCompare()}
            className="rounded-lg px-3 py-2 text-xs font-bold text-stone hover:text-error"
          >
            پاک کردن
          </button>
          <Link
            href={`/compare?ids=${encodeURIComponent(ids)}`}
            className="inline-flex h-10 items-center rounded-lg bg-cypress px-4 text-sm font-bold text-ivory transition-colors hover:bg-charcoal"
          >
            مشاهده مقایسه
          </Link>
        </span>
      </div>
    </div>
  );
}
