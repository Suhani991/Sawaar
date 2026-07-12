import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { portfolioApi } from '@/api/portfolio.api';
import { PortfolioGrid } from '@components/portfolio/PortfolioGrid';
import { Spinner } from '@components/ui/Spinner';
import { getApiErrorMessage } from '@utils/apiError';
import type { PortfolioProject } from '@/types/portfolio.types';

export function PublicPortfolioPage() {
  const { username } = useParams<{ username: string }>();
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    setIsLoading(true);
    portfolioApi
      .listPublicProjects({ ownerUsername: username })
      .then((result) => setProjects(result.items))
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load this portfolio.')))
      .finally(() => setIsLoading(false));
  }, [username]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 font-display text-2xl font-semibold text-gold-400">
        @{username}&apos;s Portfolio
      </h1>

      {isLoading ? (
        <Spinner label="Loading portfolio…" />
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : (
        <PortfolioGrid projects={projects} emptyMessage="No public projects yet." />
      )}
    </section>
  );
}
