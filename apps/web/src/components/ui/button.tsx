import type { ButtonHTMLAttributes, MouseEventHandler, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant =
  | 'primary'
  | 'gold'
  | 'outline'
  | 'outlineLight'
  | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-cypress text-ivory hover:bg-charcoal',
  gold: 'bg-gold text-cypress hover:brightness-95',
  outline:
    'border border-hairline bg-white text-cypress hover:border-gold hover:bg-ivory',
  /** For Cypress/dark surfaces — ivory text stays legible (no bg override). */
  outlineLight:
    'border border-ivory/40 bg-transparent text-ivory hover:border-ivory hover:bg-ivory/10',
  ghost: 'text-cypress hover:bg-white/70',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-sm',
  md: 'h-11 px-6 text-base',
  lg: 'h-12 px-8 text-lg',
};

const BASE_CLASSES =
  'inline-flex items-center justify-center gap-2 rounded-lg font-fa font-bold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50';

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** When set, renders an anchor instead of a <button>. */
  href?: string;
  className?: string;
  children: ReactNode;
  disabled?: boolean;
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
  onClick?: MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  ariaLabel?: string;
  title?: string;
};

export function Button({
  variant = 'primary',
  size = 'md',
  href,
  className,
  children,
  disabled,
  type = 'button',
  onClick,
  ariaLabel,
  title,
}: ButtonProps) {
  const classes = cn(
    BASE_CLASSES,
    VARIANT_CLASSES[variant],
    SIZE_CLASSES[size],
    className,
  );

  if (href && !disabled) {
    return (
      <a
        href={href}
        className={classes}
        aria-label={ariaLabel}
        title={title}
        onClick={onClick}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      aria-label={ariaLabel}
      title={title}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
