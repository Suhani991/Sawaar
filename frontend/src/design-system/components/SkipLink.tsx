interface SkipLinkProps {
  targetId?: string;
}

/** Visually hidden until focused — lets keyboard users jump past the sidebar/navbar straight to page content. */
export function SkipLink({ targetId = 'main-content' }: SkipLinkProps) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-charcoal focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-ivory"
    >
      Skip to main content
    </a>
  );
}
