import { useEffect, useState } from 'react';
import { useAuth } from '@hooks/useAuth';
import { searchApi } from '@/api/search.api';
import type { PublicProfile } from '@/types/profile.types';
import type { PortfolioProject } from '@/types/portfolio.types';
import type { Collaboration } from '@/types/collaboration.types';
import type { RecommendedJob } from '@/types/search.types';

interface UseDiscoveryResult {
  recommendedDesigners: PublicProfile[];
  recommendedJobs: RecommendedJob[];
  recommendedCollaborations: Collaboration[];
  trendingPortfolios: PortfolioProject[];
  isLoading: boolean;
}

/** Home/Discovery-page data: personalized recommendations (only once logged in) plus trending portfolios (public, always shown). */
export function useDiscovery(): UseDiscoveryResult {
  const { isAuthenticated } = useAuth();
  const [recommendedDesigners, setRecommendedDesigners] = useState<PublicProfile[]>([]);
  const [recommendedJobs, setRecommendedJobs] = useState<RecommendedJob[]>([]);
  const [recommendedCollaborations, setRecommendedCollaborations] = useState<Collaboration[]>([]);
  const [trendingPortfolios, setTrendingPortfolios] = useState<PortfolioProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);

    const requests: Promise<void>[] = [
      searchApi.getTrendingPortfolios(10).then((items) => {
        if (!cancelled) setTrendingPortfolios(items);
      }),
    ];

    if (isAuthenticated) {
      requests.push(
        searchApi.getRecommendedDesigners(6).then((items) => {
          if (!cancelled) setRecommendedDesigners(items);
        }),
        searchApi.getRecommendedJobs(6).then((items) => {
          if (!cancelled) setRecommendedJobs(items);
        }),
        searchApi.getRecommendedCollaborations(6).then((items) => {
          if (!cancelled) setRecommendedCollaborations(items);
        }),
      );
    }

    Promise.allSettled(requests).finally(() => {
      if (!cancelled) setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  return { recommendedDesigners, recommendedJobs, recommendedCollaborations, trendingPortfolios, isLoading };
}
