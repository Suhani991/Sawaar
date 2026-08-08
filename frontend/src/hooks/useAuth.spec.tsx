import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAuth } from '@hooks/useAuth';
import { AuthContext, type AuthContextValue } from '@contexts/AuthContextBase';

describe('useAuth', () => {
  it('throws when used outside an AuthProvider', () => {
    expect(() => renderHook(() => useAuth())).toThrow(
      'useAuth must be used within an AuthProvider',
    );
  });

  it('returns the provided context value when wrapped in a provider', () => {
    const value: AuthContextValue = {
      user: null,
      permissions: [],
      isLoading: false,
      isAuthenticated: false,
      photoUrl: null,
      setPhotoUrl: () => {},
      login: async () => {},
      register: async () => {},
      logout: async () => {},
    };

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
      ),
    });

    expect(result.current).toBe(value);
  });
});
