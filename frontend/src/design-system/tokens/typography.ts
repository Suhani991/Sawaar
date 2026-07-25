/**
 * Typography scale. Tailwind utilities remain the primary way components
 * consume this (e.g. `text-3xl font-display`) — this file documents the
 * scale in one place and gives non-visual code (e.g. computing a line height
 * for a canvas measurement) a typed reference.
 */

export const fontFamily = {
  display: "'Cormorant Garamond', ui-serif, Georgia, 'Times New Roman', serif",
  body: "'Inter', ui-sans-serif, system-ui, -apple-system, sans-serif",
} as const;

/** Display / heading scale — Cormorant Garamond, tight leading, slight negative tracking. */
export const displayScale = {
  '2xl': { fontSize: '3.5rem', lineHeight: '1.05', tracking: '-0.01em' }, // hero headlines
  xl: { fontSize: '2.75rem', lineHeight: '1.1', tracking: '-0.01em' },
  lg: { fontSize: '2.25rem', lineHeight: '1.15', tracking: '-0.01em' }, // h1
  md: { fontSize: '1.75rem', lineHeight: '1.2', tracking: '-0.01em' }, // h2
  sm: { fontSize: '1.375rem', lineHeight: '1.25', tracking: '-0.005em' }, // h3
  xs: { fontSize: '1.125rem', lineHeight: '1.3', tracking: '0em' }, // h4
} as const;

/** Body / UI scale — Inter, relaxed leading for readability. */
export const bodyScale = {
  lg: { fontSize: '1.125rem', lineHeight: '1.6' }, // intros, lede paragraphs
  base: { fontSize: '1rem', lineHeight: '1.6' }, // default paragraph copy
  sm: { fontSize: '0.875rem', lineHeight: '1.5' }, // secondary text, form fields
  xs: { fontSize: '0.75rem', lineHeight: '1.45' }, // captions, metadata
} as const;

/** Functional microcopy — tracked, uppercase, distinct from paragraph text. */
export const labelScale = {
  eyebrow: { fontSize: '0.6875rem', lineHeight: '1', tracking: '0.18em', weight: 600 }, // "WELCOME BACK, ANANYA"
  nav: { fontSize: '0.8125rem', lineHeight: '1', tracking: '0.08em', weight: 600 }, // top nav items
  button: { fontSize: '0.875rem', lineHeight: '1', tracking: '0.01em', weight: 500 },
  caption: { fontSize: '0.75rem', lineHeight: '1.4', tracking: '0em', weight: 400 }, // author meta, timestamps
} as const;

export const typography = {
  fontFamily,
  display: displayScale,
  body: bodyScale,
  label: labelScale,
} as const;
