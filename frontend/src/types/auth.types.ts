import type { UserRole as SharedUserRole } from '@sawaar/shared';

/**
 * Derived from the shared enum's values rather than hand-written, so the two can
 * never drift (it was independently re-declared as a string union before this).
 *
 * A template-literal type over the string enum yields the union of its values —
 * 'designer' | 'recruiter' | 'admin' — which keeps plain string literals
 * assignable at call sites (`roles={['designer']}`) where the nominal enum type
 * itself would not be.
 */
export type UserRole = `${SharedUserRole}`;

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  isVerified: boolean;
  isSuspended: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}
