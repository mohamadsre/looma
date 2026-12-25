import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Tone = 'default' | 'muted' | 'onDark' | 'onDarkMuted';

const TONE_CLASSES: Record<Tone, string> = {
  default: 'text-charcoal',
  muted: 'text-stone',
  onDark: 'text-ivory',
  onDarkMuted: 'text-ivory/75',
};

/** Gold rule + small label. Gold is a line only — the text is never gold. */
export function Eyebrow({
  className,
  tone = 'default',
  children,
}: {
  className?: string;
  tone?: Tone;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-3 text-sm font-bold tracking-wide',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="inline-block h-px w-10 bg-gold" />
      {children}
    </span>
  );
}

type HeadingProps = {
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  tone?: Tone;
  children: ReactNode;
};

export function Heading({ as: Tag = 'h2', className, tone = 'default', children }: HeadingProps) {
  const sizeClasses =
    Tag === 'h1'
      ? 'text-4xl leading-[1.2] font-black sm:text-5xl lg:text-6xl'
      : Tag === 'h2'
        ? 'text-3xl leading-snug font-extrabold sm:text-4xl'
        : 'text-xl leading-relaxed font-bold sm:text-2xl';

  return (
    <Tag className={cn('font-fa', sizeClasses, TONE_CLASSES[tone], className)}>
      {children}
    </Tag>
  );
}

type TextProps = {
  as?: 'p' | 'span';
  className?: string;
  tone?: Tone;
  children: ReactNode;
};

export function Text({ as: Tag = 'p', className, tone = 'default', children }: TextProps) {
  return (
    <Tag className={cn('font-fa text-base leading-8', TONE_CLASSES[tone], className)}>
      {children}
    </Tag>
  );
}
