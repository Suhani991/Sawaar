import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type RegisterPayload } from '@/api/auth.api';
import { profileApi } from '@/api/profile.api';
import { getAccessToken, refreshAccessToken, setAccessToken } from '@services/tokenStore';
import type { AuthUser } from '@/types/auth.types';
import { AuthContext, type AuthContextValue } from '@contexts/AuthContextBase';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadCurrentUser = useCallback(async () => {
    try {
      const me = await authApi.getMe();
      setUser(me.user);
      setPermissions(me.permissions);
      // Best-effort — a profile fetch failing shouldn't block auth itself;
      // the navbar avatar just falls back to initials, same as today.
      profileApi
        .getMyProfile()
        .then((profile) => setPhotoUrl(profile.photoUrl))
        .catch(() => setPhotoUrl(null));
    } catch {
      setUser(null);
      setPermissions([]);
      setPhotoUrl(null);
    }
  }, []);

  useEffect(() => {
    // A page reload loses the in-memory access token (it's never persisted —
    // see services/tokenStore.ts) but the httpOnly refresh cookie survives,
    // so a silent refresh re-establishes the session before we ask /auth/me.
    (async () => {
      if (!getAccessToken()) {
        await refreshAccessToken();
      }
      await loadCurrentUser();
      setIsLoading(false);
    })();
  }, [loadCurrentUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await authApi.login({ email, password });
      setAccessToken(result.accessToken);
      await loadCurrentUser();
    },
    [loadCurrentUser],
  );

  const register = useCallback(
    async (payload: RegisterPayload) => {
      const result = await authApi.register(payload);
      setAccessToken(result.accessToken);
      await loadCurrentUser();
    },
    [loadCurrentUser],
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
      setPermissions([]);
      setPhotoUrl(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      permissions,
      isLoading,
      isAuthenticated: user !== null,
      photoUrl,
      setPhotoUrl,
      login,
      register,
      logout,
    }),
    [user, permissions, isLoading, photoUrl, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
