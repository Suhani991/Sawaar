import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Keeps `<link rel="canonical">` in sync with the current route on every
 * navigation — the same origin/path with no query string, so search engines
 * don't treat `/jobs/browse?category=x` variants as duplicate pages of
 * `/jobs/browse`. Renders nothing; it only ever touches `document.head`.
 */
export function CanonicalUrl() {
  const location = useLocation();

  useEffect(() => {
    const url = `${window.location.origin}${location.pathname}`;
    let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
  }, [location.pathname]);

  return null;
}
