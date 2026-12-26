'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

export type GalleryMedia = {
  id: string;
  kind: string; // image | macro | video
  url: string;
  altFa: string | null;
};

/** PDP gallery: main media + thumbnails; macro previews are labelled. */
export function ProductGallery({ media }: { media: GalleryMedia[] }) {
  const [index, setIndex] = useState(0);
  const current = media[index];
  if (!current) {
    return (
      <div className="flex h-80 items-center justify-center rounded-xl border border-dashed border-hairline bg-white text-sm text-stone">
        تصویر ثبت نشده است
      </div>
    );
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-xl border border-hairline bg-white">
        {current.kind === 'video' ? (
          <video src={current.url} controls className="h-80 w-full object-contain sm:h-96" preload="metadata">
            {current.altFa}
          </video>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current.url}
            alt={current.altFa ?? ''}
            className="h-80 w-full object-cover sm:h-96"
          />
        )}
        {current.kind === 'macro' && (
          <span className="absolute end-3 top-3">
            <Badge tone="demo">پیش‌نمایش بافت</Badge>
          </span>
        )}
      </div>

      {media.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1" role="tablist" aria-label="تصاویر محصول">
          {media.map((m, i) => (
            <button
              key={m.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={m.altFa ?? `تصویر ${i + 1}`}
              onClick={() => setIndex(i)}
              className={cn(
                'h-20 w-24 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition-colors',
                i === index ? 'border-gold' : 'border-hairline hover:border-stone',
              )}
            >
              {m.kind === 'video' ? (
                <span className="flex h-full items-center justify-center text-xs font-bold text-cypress">ویدیو</span>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" loading="lazy" className="h-full w-full object-cover" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
