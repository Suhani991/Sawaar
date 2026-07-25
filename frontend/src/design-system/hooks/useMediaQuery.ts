import { useEffect, useState } from 'react';

/** Reactive `window.matchMedia` boolean — e.g. `useMediaQuery('(min-width: 1024px)')`. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const mediaQueryList = window.matchMedia(query);
    const handleChange = (): void => setMatches(mediaQueryList.matches);

    handleChange();
    mediaQueryList.addEventListener('change', handleChange);
    return () => mediaQueryList.removeEventListener('change', handleChange);
  }, [query]);

  return matches;
}

/** Convenience wrapper matching the design-system's named `breakpoint` tokens. */
export function useBreakpoint(minWidthPx: number): boolean {
  return useMediaQuery(`(min-width: ${minWidthPx}px)`);
}
