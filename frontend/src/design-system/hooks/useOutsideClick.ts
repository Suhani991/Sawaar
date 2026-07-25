import { useEffect } from 'react';

/** Fires `handler` on a pointerdown outside `ref.current` — dropdown/tooltip/menu dismissal. */
export function useOutsideClick(ref: React.RefObject<HTMLElement | null>, handler: () => void, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;

    function handlePointerDown(event: PointerEvent): void {
      const target = event.target as Node;
      if (ref.current && !ref.current.contains(target)) {
        handler();
      }
    }

    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [ref, handler, enabled]);
}
