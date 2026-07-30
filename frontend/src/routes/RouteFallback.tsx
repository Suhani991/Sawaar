import { Logo } from '@design-system/components';

/** The Suspense fallback shown while a code-split route's chunk loads — a lazily-loaded page swaps in over the persistent shell (sidebar/navbar) rather than replacing it. */
export function RouteFallback() {
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-charcoal">
      <div className="animate-breathe">
        <Logo variant="icon" size={64} />
      </div>
      <p className="text-eyebrow">Loading…</p>
    </div>
  );
}
