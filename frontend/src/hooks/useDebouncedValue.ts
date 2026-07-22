import { useEffect, useState } from 'react';

/** Delays reflecting `value` until it's stopped changing for `delayMs` — used by the search bar so autocomplete doesn't fire on every keystroke. */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
