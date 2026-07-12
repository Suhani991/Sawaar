import { createContext } from 'react';
import type { RegisterPayload } from '@/api/auth.api';
import type { AuthUser } from '@/types/auth.types';

export interface AuthContextValue {
  user: AuthUser | null;
  permissions: string[];
  isLoading: boolean;
  isAuthenticated: boolean;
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
