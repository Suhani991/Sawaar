import { useAuth } from '@hooks/useAuth';
import { useDiscovery } from '@hooks/useDiscovery';
import { HeroSection } from '@components/home/HeroSection';
import { QuickActionsSection } from '@components/home/QuickActionsSection';
import { FeedPreviewSection } from '@components/home/FeedPreviewSection';
import { AiInsightsSection } from '@components/home/AiInsightsSection';
import { JobsPreviewSection } from '@components/home/JobsPreviewSection';
import { DiscoverySection } from '@components/home/DiscoverySection';

/**
 * The authenticated Home Dashboard (Sprint 17D) — the first page to use the
 * standard page container documented in `MainLayout`
 * (`mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8`) instead of inventing its
 * own width, since it has no prior layout to stay visually compatible with.
 *
 * Logged-out visitors still land here unauthenticated (routing is
 * unchanged) and see a minimal public placeholder instead of personalized
 * content that doesn't exist for them yet.
 */
export function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const { trendingPortfolios, recommendedDesigners, recommendedJobs, recommendedCollaborations, isLoading } =
    useDiscovery();

  if (!isAuthenticated || !user) {
    return (
      <section className="flex min-h-[80vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-display text-4xl font-bold tracking-tight text-clay">SAWAAR</h1>
        <p className="max-w-md text-stone">
          AI-powered professional networking platform for fashion designers. Project foundation is live —
          features ship epic by epic.
        </p>
      </section>
    );
  }

  const isDesigner = user.role === 'designer';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <HeroSection user={user} featuredPortfolio={trendingPortfolios[0]} />

      <QuickActionsSection role={user.role} />

      {isDesigner ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <FeedPreviewSection useRecommended />
          </div>
          <div className="flex flex-col gap-6 lg:col-span-1">
            <AiInsightsSection />
            <JobsPreviewSection isLoading={isLoading} recommendedJobs={recommendedJobs} />
          </div>
        </div>
      ) : (
        <FeedPreviewSection useRecommended={false} />
      )}

      <DiscoverySection
        isLoading={isLoading}
        trendingPortfolios={trendingPortfolios}
        recommendedDesigners={recommendedDesigners}
        recommendedCollaborations={recommendedCollaborations}
      />
    </div>
  );
}
