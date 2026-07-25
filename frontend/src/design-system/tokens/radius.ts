/**
 * Border-radius scale — matches Tailwind's default rounded-* scale exactly.
 * Documented here so component authors pick a named tier instead of an
 * arbitrary value; the reference image is consistently generous (imagery and
 * cards are never sharp-cornered).
 */
export const radius = {
  sm: '0.375rem', // 6px  — small tags, inline pills' inner elements
  md: '0.5rem', // 8px   — inputs, buttons
  lg: '0.75rem', // 12px  — compact cards
  xl: '1rem', // 16px    — Card / .surface default
  '2xl': '1.5rem', // 24px — hero imagery, large panels
  full: '9999px', // avatars, pills, icon buttons
} as const;
