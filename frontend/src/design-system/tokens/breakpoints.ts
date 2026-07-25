/**
 * Breakpoints — Tailwind's defaults, used desktop-first (the reference
 * layout is a 3-column dashboard that progressively sheds columns going
 * down, rather than a mobile layout scaled up).
 */
export const breakpoint = {
  sm: '640px', // large phone
  md: '768px', // tablet — right rail typically drops here
  lg: '1024px', // small laptop — sidebar collapses to icons or a drawer here
  xl: '1280px', // desktop — full 3-column layout
  '2xl': '1536px',
} as const;
