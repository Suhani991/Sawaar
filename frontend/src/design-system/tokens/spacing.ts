/**
 * 4px base spacing scale (matches Tailwind's default scale exactly — this
 * file documents the rungs SAWAAR actually uses so component authors pick
 * from a known vocabulary instead of arbitrary values).
 */
export const space = {
  0: '0px',
  1: '0.25rem', // 4px  — icon-to-label gaps
  2: '0.5rem', // 8px  — tight inline gaps
  3: '0.75rem', // 12px — form field internal padding
  4: '1rem', // 16px — default gap between related elements
  5: '1.25rem',
  6: '1.5rem', // 24px — card padding
  8: '2rem', // 32px — gap between cards in a grid
  10: '2.5rem',
  12: '3rem', // 48px — section internal padding (mobile)
  16: '4rem', // 64px — section vertical rhythm (desktop)
  20: '5rem',
  24: '6rem', // section padding, generous — "whitespace is the luxury"
} as const;

/** Named container widths — centered reading/content measures. */
export const containerWidth = {
  narrow: '42rem', // 672px  — long-form text (mentor chat, article body)
  content: '72rem', // 1152px — standard page content column
  wide: '90rem', // 1440px — dashboard/analytics-density layouts
} as const;

/** Section vertical padding — desktop-first, degrading on smaller viewports. */
export const sectionPadding = {
  y: { base: space[12], md: space[16], lg: space[24] },
  x: { base: space[4], md: space[6], lg: space[8] },
} as const;

/** Card internal padding + the gap between sibling cards in a grid. */
export const cardSpacing = {
  padding: space[6],
  gap: space[6],
  gapCompact: space[4],
} as const;
