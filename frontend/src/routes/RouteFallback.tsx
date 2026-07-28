import { Spinner } from '@components/ui/Spinner';

/** The Suspense fallback shown while a code-split route's chunk loads — a lazily-loaded page swaps in over the persistent shell (sidebar/navbar) rather than replacing it. */
export function RouteFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner label="Loading…" />
    </div>
  );
}
