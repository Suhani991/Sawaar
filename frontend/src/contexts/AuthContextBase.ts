import { createContext } from 'react';
import type { RegisterPayload } from '@/api/auth.api';
import type { AuthUser } from '@/types/auth.types';

export interface AuthContextValue {
  user: AuthUser | null;
  permissions: string[];
  isLoading: boolean;
  isAuthenticated: boolean;
  /**
   * The signed-in user's profile photo — `AuthUser` (from `/auth/me`) has no
   * `photoUrl` field, since that lives on the separate `Profile` document,
   * not `User`. Chrome that renders an avatar anywhere outside the profile
   * pages themselves (the navbar trigger, the admin rail) has no other way
   * to reach it, so it's fetched once here and shared.
   */
  photoUrl: string | null;
  /** Called right after a successful photo upload so every avatar on screen updates without a reload. */
  setPhotoUrl: (url: string | null) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
}

/**
 * Split from AuthContext.tsx so that file only exports the Provider
 * component — exporting a non-component value alongside a component from
 * the same file disables React Fast Refresh for it.
 */
export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
