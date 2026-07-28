/**
 * Chart color roles for the Analytics dashboard. Single-series accent and the
 * sequential/status ramps reuse SAWAAR's existing design tokens directly (as
 * CSS custom properties), so chart color always tracks the palette rather
 * than drifting from it — the previous version of this file hardcoded a gold
 * hex (`#c9a961`) that matched none of the app's actual tokens.
 *
 * Multi-series identity encoding needs genuinely distinct, colorblind-safe
 * hues that the app's muted editorial tokens can't provide — validated: the
 * token palette (clay/olive/honey/sage) fails the categorical chroma and CVD
 * checks (`node scripts/validate_palette.js "#9c5f57,#8c9473,#9a7a33,#5f7355"
 * --mode light --surface "#f8f5f0"` → chroma-floor and normal-vision FAILs).
 * `CHART_CATEGORICAL` instead uses the dataviz skill's documented default
 * order, re-validated against SAWAAR's own ivory surface:
 * `node scripts/validate_palette.js
 * "#2a78d6,#eb6834,#1baf7a,#eda100,#e87ba4,#008300,#4a3aa7,#e34948"
 * --mode light --surface "#f8f5f0"` → all adjacent-pair checks pass (the
 * relevant check for this app's line/bar charts, never scatter or
 * small-multiples). The contrast WARN on several slots is mitigated by
 * `ActivityLineChart`'s existing hover tooltip (visible text labels) and its
 * "View data" table twin — never color alone.
 */
export const CHART_ACCENT = 'var(--color-clay)';

/** Rose → clay, light→dark — the sequential ramp for magnitude (ProgressRing's fill/track). */
export const CHART_SEQUENTIAL = [
  'var(--color-rose-200)',
  'var(--color-rose-300)',
  'var(--color-rose-400)',
  'var(--color-rose-500)',
  'var(--color-rose-600)',
  'var(--color-clay)',
] as const;

/** Fixed hue order — identity encoding for multi-series charts. Never reorder; never cycle past index 7. */
export const CHART_CATEGORICAL = [
  '#2a78d6', // 1 blue
  '#eb6834', // 2 orange
  '#1baf7a', // 3 aqua
  '#eda100', // 4 yellow
  '#e87ba4', // 5 magenta
  '#008300', // 6 green
  '#4a3aa7', // 7 violet
  '#e34948', // 8 red
] as const;

/** Reuses the app's existing success/error/muted tokens — a status color must never impersonate a series. */
export const CHART_STATUS = {
  positive: 'var(--color-sage)',
  negative: 'var(--color-terracotta)',
  neutral: 'var(--color-stone)',
} as const;

export function categoricalColor(index: number): string {
  return CHART_CATEGORICAL[index % CHART_CATEGORICAL.length];
}
