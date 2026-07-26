import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { portfolioApi } from '@/api/portfolio.api';
import { PortfolioGrid } from '@components/portfolio/PortfolioGrid';
import { Button, Icon, Skeleton } from '@design-system/components';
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
    <section className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-eyebrow">Your Lookbook</p>
          <h1 className="font-display text-3xl text-charcoal">My Portfolio</h1>
        </div>
        <Link to={ROUTES.PORTFOLIO_NEW}>
          <Button>
            <Icon icon={Upload} size="sm" /> New Project
          </Button>
        </Link>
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
        <PortfolioGrid
          projects={projects}
          emptyMessage="You haven't created any portfolio projects yet."
          emptyAction={
            <Link to={ROUTES.PORTFOLIO_NEW}>
              <Button>Create Your First Project</Button>
            </Link>
          }
        />
      )}
    </section>
  );
}
