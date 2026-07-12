import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Testing Library's own auto-cleanup relies on detecting global test hooks;
// this project runs Vitest with globals: false (explicit imports, matching
// the backend's test config), so it's registered explicitly here instead —
// without it, DOM from one test's render() leaks into the next.
afterEach(() => {
  cleanup();
});
