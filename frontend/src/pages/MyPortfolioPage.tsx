import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { portfolioApi } from '@/api/portfolio.api';
import { PortfolioGrid } from '@components/portfolio/PortfolioGrid';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { ROUTES } from '@constants/routes.constants';
import { getApiErrorMessage } from '@utils/apiError';
import type { PortfolioProject } from '@/types/portfolio.types';

export function MyPortfolioPage() {
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    portfolioApi
      .listMyProjects()
      .then((result) => setProjects(result.items))
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your portfolio.')))
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold text-gold-400">My Portfolio</h1>
        <Link to={ROUTES.PORTFOLIO_NEW}>
          <Button>New Project</Button>
        </Link>
      </div>

      {isLoading ? (
        <Spinner label="Loading your projects…" />
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : (
        <PortfolioGrid
          projects={projects}
          emptyMessage="You haven't created any portfolio projects yet."
        />
      )}
    </section>
  );
}
