import { LandingHero } from '@components/landing/LandingHero';
import { LandingFeatures } from '@components/landing/LandingFeatures';
import { LandingAbout } from '@components/landing/LandingAbout';
import { LandingFaq } from '@components/landing/LandingFaq';
import { LandingFinalCta } from '@components/landing/LandingFinalCta';
import type { PortfolioProject } from '@/types/portfolio.types';

interface LandingPageProps {
  trendingPortfolios: PortfolioProject[];
}

/**
 * The public-facing marketing page (Sprint 18) — rendered by `HomePage` for
 * logged-out visitors in place of the old placeholder. Not its own route:
 * `HomePage` still owns `/`, so routing is unchanged.
 */
export function LandingPage({ trendingPortfolios }: LandingPageProps) {
  return (
    <>
      <LandingHero featuredPortfolios={trendingPortfolios} />
      <LandingFeatures portfolios={trendingPortfolios} />
      <LandingAbout />
      <LandingFaq />
      <LandingFinalCta />
    </>
  );
}
