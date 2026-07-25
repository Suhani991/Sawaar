/**
 * Screen-reader-only utility class — visually hidden but still announced and
 * still reachable by keyboard/AT. Tailwind ships `sr-only` out of the box;
 * this constant exists so components reference one named export instead of
 * a hard-coded string, matching the rest of the token-driven approach.
 */
export const visuallyHidden = 'sr-only';

/**
 * The exact focus-ring utility classes used globally (mirrors the
 * `:focus-visible` rule in `src/styles/index.css`). Use on any custom
 * interactive element that suppresses the native outline (e.g. a
 * custom-styled checkbox) so it still gets a visible ring.
 */
export const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay';
