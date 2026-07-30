import { cn } from '@design-system/utilities';

type LogoVariant = 'icon' | 'wordmark' | 'horizontal' | 'stacked';

interface LogoProps {
  /** `icon` is the illustration alone (square). `wordmark` is the "SAWAAR" type alone. `horizontal` places them side by side — the compact nav/header lockup. `stacked` is the full illustration-above-wordmark composition. */
  variant?: LogoVariant;
  /** Pixel height of the mark (for `horizontal`, the height of its icon). Width follows the asset's own aspect ratio. */
  size?: number;
  /** Supply when the mark has no adjacent text naming it (loading/error states); omit when a wrapping `<Link>`/heading already does. */
  title?: string;
  className?: string;
}

// Tailwind's preflight resets `img { height: auto }`, which overrides the
// plain HTML `height` attribute (a CSS rule always beats a presentation
// attribute) — every size here has to be forced via inline `style`, not the
// `width`/`height` props, or every image renders at its native pixel size
// regardless of the requested `size`.

function Icon({ size }: { size: number }) {
  return (
    <img
      src="/brand/icon-256.png"
      alt=""
      aria-hidden="true"
      style={{ height: size, width: size, display: 'block' }}
    />
  );
}

function Wordmark({ height }: { height: number }) {
  return (
    <img
      src="/brand/logo-wordmark-transparent.png"
      alt=""
      aria-hidden="true"
      style={{ height, width: 'auto', display: 'block' }}
    />
  );
}

/**
 * SAWAAR's brand mark — a hand-illustrated figure in a fashion silhouette,
 * set inside an arch, paired with the "SAWAAR" wordmark. Sourced from a
 * fixed illustration (not vector paths drawn by this codebase), so unlike
 * the identity it replaced this component can't recolor itself per theme —
 * it renders the artwork's own colors as supplied. See
 * `docs/DESIGN-SYSTEM.md` § Logo for clear-space/minimum-size rules: the
 * illustration only stays legible at 48px and up, which is why `icon` and
 * `wordmark` exist as separate crops for compact/small-size contexts rather
 * than shrinking the full `stacked` lockup.
 */
export function Logo({ variant = 'stacked', size = 96, title, className }: LogoProps) {
  const labelProps = title ? { role: 'img' as const, 'aria-label': title } : { 'aria-hidden': true as const };

  if (variant === 'icon') {
    return (
      <span className={cn('inline-block', className)} {...labelProps}>
        <Icon size={size} />
      </span>
    );
  }

  if (variant === 'wordmark') {
    return (
      <span className={cn('inline-block', className)} {...labelProps}>
        <Wordmark height={size * 0.5} />
      </span>
    );
  }

  if (variant === 'horizontal') {
    return (
      <span className={cn('inline-flex items-center gap-2', className)} {...labelProps}>
        <Icon size={size} />
        <Wordmark height={size * 0.62} />
      </span>
    );
  }

  // stacked
  return (
    <span className={cn('inline-block', className)} {...labelProps}>
      <img
        src="/brand/logo-stacked-transparent.png"
        srcSet="/brand/logo-stacked-transparent.png 1x, /brand/logo-stacked-transparent@2x.png 2x"
        alt=""
        aria-hidden="true"
        style={{ height: size, width: 'auto', display: 'block' }}
      />
    </span>
  );
}
