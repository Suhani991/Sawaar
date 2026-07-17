import { useEffect, useState } from 'react';
import { profileApi } from '@/api/profile.api';
import type { PublicProfile } from '@/types/profile.types';

/**
 * A feed page renders many post/comment cards that often share the same
 * author — this module-level cache (plus in-flight dedup) means scrolling a
 * feed never re-fetches the same designer's profile twice, mirroring the
 * dedup pattern tokenStore.ts uses for concurrent refresh calls.
 */
const profileCache = new Map<string, PublicProfile>();
const inFlight = new Map<string, Promise<PublicProfile>>();

function fetchAuthorProfile(userId: string): Promise<PublicProfile> {
  const cached = profileCache.get(userId);
  if (cached) {
    return Promise.resolve(cached);
  }
  const existing = inFlight.get(userId);
  if (existing) {
    return existing;
  }
  const promise = profileApi.getPublicProfileById(userId).then((profile) => {
    profileCache.set(userId, profile);
    inFlight.delete(userId);
    return profile;
  });
  inFlight.set(userId, promise);
  return promise;
}

export function useAuthorProfile(userId: string): { profile: PublicProfile | null; isLoading: boolean } {
  const [profile, setProfile] = useState<PublicProfile | null>(profileCache.get(userId) ?? null);
  const [isLoading, setIsLoading] = useState(!profileCache.has(userId));

  useEffect(() => {
    const cached = profileCache.get(userId);
    if (cached) {
      setProfile(cached);
      setIsLoading(false);
      return;
    }
    let cancelled = false;
    setIsLoading(true);
    fetchAuthorProfile(userId)
      .then((result) => {
        if (!cancelled) setProfile(result);
      })
      .catch(() => {
        // A missing/deleted author shouldn't break the card — it just renders without a name.
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { profile, isLoading };
}
