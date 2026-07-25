/**
 * Typed mirror of the color scale defined in `src/styles/index.css`'s
 * `@theme` block. The CSS custom properties are the runtime source of truth
 * for anything styled with Tailwind utilities or `var(--color-*)`; this file
 * exists only for code that needs a raw hex string in JavaScript (chart
 * fills/strokes, canvas, dynamically computed styles) and cannot use a
 * Tailwind class. Keep the two in sync by hand — there is no build-time
 * codegen between them.
 */

export const surfaceColors = {
  ivory: '#f8f5f0',
  sand: '#efe7dc',
  linen: '#fcfaf6',
} as const;

export const inkColors = {
  charcoal: '#2d2d2d',
  stone: '#6f6f6f',
} as const;

export const lineColors = {
  beige: '#ded7cc',
} as const;

/** Dusty rose — the primary accent. Reserve `rose400`+ for fills, `clay` for accent text. */
export const roseColors = {
  rose200: '#ebd8d8',
  rose300: '#dcc0c0',
  rose400: '#cfa5a5',
  rose500: '#b98a8a',
  rose600: '#9e6e6e',
  clay: '#9c5f57',
} as const;

/** Muted olive — the secondary accent. Convention: olive marks AI/analytical surfaces, rose marks actions/identity. */
export const oliveColors = {
  olive300: '#b9be9f',
  olive400: '#a3aa8c',
  olive500: '#8c9473',
  olive600: '#6e7659',
} as const;

export const semanticColors = {
  success: '#5f7355', // sage
  warning: '#9a7a33', // honey
  error: '#a24f38', // terracotta
} as const;

export const colors = {
  ...surfaceColors,
  ...inkColors,
  ...lineColors,
  ...roseColors,
  ...oliveColors,
  ...semanticColors,
} as const;

export type ColorToken = keyof typeof colors;
