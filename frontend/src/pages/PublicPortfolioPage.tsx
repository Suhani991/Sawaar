import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { portfolioApi } from '@/api/portfolio.api';
import { PortfolioGrid } from '@components/portfolio/PortfolioGrid';
import { Skeleton } from '@design-system/components';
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
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="mb-8">
        <p className="text-eyebrow">Lookbook</p>
        <h1 className="font-display text-3xl text-charcoal">@{username}</h1>
      </div>

      {isLoading ? (
        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4 [&>*]:mb-4">
          {['h-64', 'h-80', 'h-72', 'h-56'].map((heightClass, i) => (
            <Skeleton key={i} className={`w-full rounded-2xl ${heightClass}`} />
          ))}
        </div>
      ) : error ? (
        <p className="text-sm text-terracotta">{error}</p>
      ) : (
        <PortfolioGrid projects={projects} emptyMessage="No public projects yet." />
      )}
    </section>
  );
}
