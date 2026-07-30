import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Icon, Reveal } from '@design-system/components';
import { cn } from '@design-system/utilities';

interface LandingStoryRowProps {
  eyebrow: string;
  title: string;
  description: string;
  bullets?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  visual: ReactNode;
  /** Puts the visual on the left instead of the right. */
  reverse?: boolean;
}

/**
 * One alternating editorial row — copy on one side, a real (or clearly
 * illustrative) product visual on the other. The landing page's four
 * headline sections (AI, Portfolio, Community, Recruiting) are each one of
 * these rather than a grid of same-weight feature cards, per "storytelling
 * over listing."
 */
export function LandingStoryRow({
  eyebrow,
  title,
  description,
  bullets = [],
  ctaLabel,
  ctaHref,
  visual,
  reverse = false,
}: LandingStoryRowProps) {
  return (
    <Reveal
      as="div"
      className={cn(
        'grid items-center gap-10 lg:grid-cols-2 lg:gap-16',
        reverse && 'lg:[&>*:first-child]:order-2',
      )}
    >
      <div>
        <p className="text-eyebrow text-clay">{eyebrow}</p>
        <h3 className="mt-3 font-display text-3xl text-charcoal sm:text-4xl">{title}</h3>
        <p className="mt-4 max-w-md text-base text-stone">{description}</p>

        {bullets.length > 0 && (
          <ul className="mt-6 flex flex-col gap-2.5">
            {bullets.map((bullet) => (
              <li key={bullet} className="flex items-start gap-2.5 text-sm text-charcoal">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-clay" aria-hidden="true" />
                {bullet}
              </li>
            ))}
          </ul>
        )}

        {ctaLabel && ctaHref && (
          <Link
            to={ctaHref}
            className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-charcoal transition-colors duration-150 hover:text-clay"
          >
            {ctaLabel} <Icon icon={ArrowRight} size="sm" />
          </Link>
        )}
      </div>

      <div>{visual}</div>
    </Reveal>
  );
}
