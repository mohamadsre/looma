import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone =
  | 'demo'
  | 'onDark'
  | 'neutral'
  | 'success'
  | 'warning'
  | 'error';

const TONE_CLASSES: Record<BadgeTone, string> = {
  demo: 'border-gold bg-gold/15 text-cypress',
  /** Demonstration badge on Cypress/dark surfaces. */
  onDark: 'border-ivory/40 bg-ivory/10 text-ivory',
  neutral: 'border-hairline bg-white text-stone',
  success: 'border-success/40 bg-success/10 text-success',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  error: 'border-error/40 bg-error/10 text-error',
};

type BadgeProps = {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
};

/** Small status label. `demo` marks clearly-labelled demonstration content. */
export function Badge({ tone = 'neutral', className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
