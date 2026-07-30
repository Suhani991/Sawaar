import { describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import App from './App';

/**
 * A whole-app smoke test: renders the real provider tree (BrowserRouter →
 * AuthProvider → AppRoutes) the way index.html actually boots it. This is
 * the class of regression a per-component test can't catch — a module-scope
 * throw (e.g. a missing VITE_ env var in constants/env.constants.ts) crashes
 * before any component even mounts, producing a blank white page with
 * nothing but a console error. Network calls are mocked so this stays
 * deterministic and doesn't depend on a backend actually running.
 */
vi.mock('@services/tokenStore', () => ({
  getAccessToken: vi.fn().mockReturnValue(null),
  setAccessToken: vi.fn(),
  refreshAccessToken: vi.fn().mockResolvedValue(null),
}));

vi.mock('@/api/auth.api', () => ({
  authApi: {
    getMe: vi.fn().mockRejectedValue(new Error('not authenticated')),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

describe('App', () => {
  it('renders the home page instead of a blank screen', async () => {
    render(<App />);
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Stitch Your Story.' })).toBeInTheDocument(),
    );
    expect(document.body.textContent).not.toBe('');
  });
});
