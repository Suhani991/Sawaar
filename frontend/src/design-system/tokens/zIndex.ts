/**
 * Named z-index tiers. Components reference these (as plain Tailwind `z-*`
 * classes matching the values below) rather than picking arbitrary numbers,
 * so stacking order stays predictable as more overlay types are added.
 *
 * `stickyNav` (10) matches the existing `Navbar`'s `z-10`. Pre-existing
 * inline page modals (e.g. `ApplyJobModal`) use a bare `z-20` today; they are
 * out of scope for this sprint and expected to migrate onto `Modal` (below)
 * in a later pass, at which point the numeric overlap with `dropdown` stops
 * mattering.
 */
export const zIndex = {
  base: 0,
  stickyNav: 10, // Navbar (matches existing MainLayout header)
  dropdown: 20, // Select menus, autocomplete panels
  drawer: 30,
  modal: 40,
  toast: 50,
  tooltip: 60, // always above everything else it's attached to
} as const;

export type ZIndexToken = keyof typeof zIndex;
