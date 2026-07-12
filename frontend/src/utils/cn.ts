/**
 * Minimal class-name joiner — sufficient here since components only ever
 * compose their own known Tailwind classes conditionally, never merge
 * arbitrary external class strings that could conflict (which is the actual
 * problem `tailwind-merge` solves) — so no extra dependency is warranted.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
