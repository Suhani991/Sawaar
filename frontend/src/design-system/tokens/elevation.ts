/**
 * Elevation (shadow) scale — mirrors the `--shadow-*` theme tokens in
 * `src/styles/index.css`. Always soft and warm-tinted (a `color-mix` against
 * charcoal), never a harsh neutral-black shadow or a glow.
 */
export const elevation = {
  /** Resting card surfaces — `Card` / `.surface`. Tailwind: `shadow-whisper`. */
  whisper: '0 1px 2px rgba(45, 45, 45, 0.04)',
  /** Hover-lifted interactive cards. Tailwind: `shadow-raised`. */
  raised: '0 10px 30px -12px rgba(45, 45, 45, 0.18)',
  /** Overlays above the whole page — Modal, Drawer, Toast, Tooltip. Tailwind: `shadow-floating`. */
  floating: '0 24px 48px -16px rgba(45, 45, 45, 0.22)',
} as const;

export type ElevationToken = keyof typeof elevation;
