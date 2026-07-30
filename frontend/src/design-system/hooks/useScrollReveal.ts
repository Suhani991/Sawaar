import { useEffect, useRef, useState } from 'react';

/**
 * Fires once when the element first scrolls into view, then disconnects —
 * a landing-page section shouldn't re-hide itself on scroll-back-up. Callers
 * apply their own transition classes gated on the returned boolean; the
 * global `prefers-reduced-motion` rule in `index.css` already collapses any
 * such transition to near-zero duration, so no extra guard is needed here.
 *
 * A generous `rootMargin` fires the observer while the section is still well
 * below the viewport, not right as its edge crosses in — without it, a fast
 * scroll (trackpad flick, `scrollTo`, a full-page capture tool) can outrun
 * the 700ms reveal transition and leave real content sitting at `opacity: 0`
 * with no way back, which is a real bug, not just a cosmetic timing quirk.
 */
export function useScrollReveal<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin: '0px 0px 400px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
}
