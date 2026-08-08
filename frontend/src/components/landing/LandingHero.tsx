import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button, FlowerSketch, Icon, PortfolioCard } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import type { PortfolioProject } from '@/types/portfolio.types';

interface LandingHeroProps {
  featuredPortfolios: PortfolioProject[];
}

function scrollToFeatures(event: React.MouseEvent): void {
  event.preventDefault();
  document.getElementById('platform')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * The thesis of the whole page: who SAWAAR is for, what's different, in one
 * screen. The "product preview" is two real trending portfolios (from
 * `useDiscovery`, which already fetches publicly) tilted into an editorial
 * still-life rather than a fabricated screenshot — there is no marketing
 * photography anywhere in this codebase to build a hero image from.
 */
export function LandingHero({ featuredPortfolios }: LandingHeroProps) {
  const [first, second] = featuredPortfolios;

  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:px-8 lg:pt-24">
      <FlowerSketch size={260} className="pointer-events-none absolute -left-16 -top-10 text-rose-300/[0.10]" />

      <div className="relative mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-8">
        <div>
          <p className="text-eyebrow text-clay">For fashion designers &amp; the studios who hire them</p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] text-charcoal sm:text-6xl lg:text-7xl">
            Stitch Your Story.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-stone">
            A considered home for portfolios that get seen, AI feedback that makes them better, and a job
            market built only for fashion — not another feed to scroll.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to={ROUTES.REGISTER}>
              <Button className="px-6 py-3 text-base">Join SAWAAR</Button>
            </Link>
            <a
              href="#platform"
              onClick={scrollToFeatures}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal transition-colors duration-150 hover:text-clay"
            >
              See how it works <Icon icon={ArrowRight} size="sm" />
            </a>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
          {second && (
            <div className="absolute -right-4 top-10 hidden w-56 rotate-6 sm:block lg:-right-2 lg:top-16 lg:w-64">
              <PortfolioCard
                href={ROUTES.PORTFOLIO_DETAIL(second.id)}
                imageUrl={second.thumbnailUrl}
                title={second.title}
                category={second.category}
                className="shadow-floating"
              />
            </div>
          )}
          {first && (
            <div className="relative w-64 -rotate-3 sm:w-72 lg:w-80">
              <PortfolioCard
                href={ROUTES.PORTFOLIO_DETAIL(first.id)}
                imageUrl={first.thumbnailUrl}
                title={first.title}
                category={first.category}
                className="shadow-floating"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
