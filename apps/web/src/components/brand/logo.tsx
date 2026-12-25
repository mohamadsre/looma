import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cn } from '@/lib/cn';

export type LogoVariant =
  | 'primary'
  | 'reversed'
  | 'stackedReversed'
  | 'monogram'
  | 'monogramIvory';

const LOGO_FILES: Record<LogoVariant, string> = {
  primary: 'LOOMA_Logo_Primary_Horizontal_v1.0.svg',
  reversed: 'LOOMA_Logo_Reversed_Horizontal_v1.0.svg',
  stackedReversed: 'LOOMA_Logo_Stacked_Reversed_v1.0.svg',
  monogram: 'LOOMA_Logo_Monogram_L_Primary_v1.0.svg',
  monogramIvory: 'LOOMA_Logo_Monogram_L_Ivory_v1.0.svg',
};

/**
 * Reads the APPROVED logo master (synced to public/brand/brand by
 * scripts/sync-brand-assets.mjs) and inlines it so the served web fonts
 * (Vazirmatn) apply to its text. The logo is never redrawn or restyled.
 * Falls back to a text lockup if assets have not been synced yet.
 */
function LogoSvg({ variant }: { variant: LogoVariant }) {
  try {
    const filePath = join(
      process.cwd(),
      'public',
      'brand',
      'brand',
      LOGO_FILES[variant],
    );
    return readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

type LogoProps = {
  variant?: LogoVariant;
  /** Height utilities, e.g. 'h-10' — width follows the master aspect ratio. */
  className?: string;
  label?: string;
};

/**
 * The masters were authored with the design-source family names
 * ('Plus Jakarta Sans', 'Vazirmatn'). The served webfonts register as
 * "...Variable" families, so map the names to the served ones — geometry,
 * colors and shapes are untouched, text simply paints in the brand fonts.
 */
function withServedFontNames(svg: string): string {
  return svg
    .replaceAll(`'Plus Jakarta Sans'`, `'Plus Jakarta Sans Variable'`)
    .replaceAll(`'Vazirmatn'`, `'Vazirmatn Variable'`)
    .replaceAll(`"Plus Jakarta Sans"`, `"Plus Jakarta Sans Variable"`)
    .replaceAll(`"Vazirmatn"`, `"Vazirmatn Variable"`);
}

export function Logo({
  variant = 'primary',
  className,
  label = 'لوما — LOOMA Textiles',
}: LogoProps) {
  const rawSvg = LogoSvg({ variant });
  const svg = rawSvg ? withServedFontNames(rawSvg) : null;

  if (!svg) {
    return (
      <span
        role="img"
        aria-label={label}
        className={cn(
          'inline-flex items-center gap-2 font-fa text-xl font-black text-cypress',
          className,
        )}
      >
        لوما
        <span className="font-latin text-sm font-bold tracking-[0.2em]">LOOMA</span>
      </span>
    );
  }

  return (
    // dir="ltr": the masters are authored LTR-first. Inside an RTL document
    // the SVG <text> elements would otherwise inherit direction:rtl and
    // place their text to the LEFT of the anchor point, breaking the lockup.
    <span
      role="img"
      dir="ltr"
      aria-label={label}
      className={cn('inline-flex [&>svg]:h-full [&>svg]:w-auto [&>svg]:max-w-full', className)}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
