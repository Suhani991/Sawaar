import { cn } from '@design-system/utilities';

interface PageEndProps {
  className?: string;
}

/**
 * A silent 20px finishing edge that closes an authenticated page — a
 * deliberately thin, dark-mocha rule, not a footer.
 *
 * No links, no copyright, no navigation, no text at all. Its only job is to
 * give the scroll a considered stopping point instead of ending on whatever
 * content happened to be last — the editorial equivalent of the blank plate
 * that closes a lookbook. Because it carries no information it is hidden
 * from assistive tech; a screen reader reaching the end of `<main>` has
 * already reached the end.
 *
 * Sits below `<main>` in the app shells (`MainLayout`, `AdminLayout`), so
 * every page inherits it without opting in.
 */
export function PageEnd({ className }: PageEndProps) {
  return <div aria-hidden="true" className={cn('h-5 w-full shrink-0 bg-mocha', className)} />;
}
