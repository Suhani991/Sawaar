import { useNavigate } from 'react-router-dom';
import { HeroContainer } from '@design-system/layouts';
import { Button, FlowerSketch } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import type { AuthUser } from '@/types/auth.types';
import type { PortfolioProject } from '@/types/portfolio.types';

interface HeroSectionProps {
  user: AuthUser;
  /** The top trending portfolio, used as a tasteful real-content backdrop image — no static placeholder asset needed. */
  featuredPortfolio?: PortfolioProject;
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** The "Create. Inspire. Elevate." editorial hero — personalized welcome over a legibility scrim. */
export function HeroSection({ user, featuredPortfolio }: HeroSectionProps) {
  const navigate = useNavigate();
  const isRecruiter = user.role === 'recruiter';

  return (
    <HeroContainer
      eyebrow={`Welcome back, ${firstName(user.name)}`}
      title={isRecruiter ? 'Discover. Hire. Elevate.' : 'Create. Inspire. Elevate.'}
      description={
        isRecruiter
          ? 'Your next great hire is already sharing their work on SAWAAR — see who stands out today.'
          : 'A platform where fashion designers connect, collaborate and grow together.'
      }
      imageUrl={featuredPortfolio?.thumbnailUrl ?? undefined}
      action={
        <Button onClick={() => navigate(isRecruiter ? ROUTES.JOBS_NEW : ROUTES.PORTFOLIO_NEW)}>
          {isRecruiter ? 'Post a Job' : 'Upload New Work'}
        </Button>
      }
      decoration={<FlowerSketch size={96} />}
    />
  );
}
