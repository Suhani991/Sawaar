import type { ReactNode } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@design-system/utilities';
import { Icon } from '../Icon';
import { Tag } from '../Tag';

const RING_RADIUS = 34;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface InsightCardProps {
  icon?: LucideIcon;
  title: string;
  score: number;
  maxScore?: number;
  scoreLabel?: string;
  /** Short descriptors shown under the score label, e.g. `['Minimal', 'Elegant', 'Modern']`. */
  descriptors?: string[];
  strengthsLabel?: string;
  strengths?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  /** A botanical accent (see `@design-system/components/botanical`) — decorative only. */
  decoration?: ReactNode;
  className?: string;
}

/**
 * The "AI Style Insight" panel from the reference image — an olive progress
 * ring, a one-line score summary, and a "Top Strengths" tag list. This is
 * the pattern every AI surface (StyleSense, TrendPulse, TalentMatch, Style
 * Mentor) should present through once pages migrate onto the design system:
 * an elegant editorial card, never a technical dashboard widget. Olive is
 * reserved for this AI-surface accent specifically — rose stays the
 * action/identity accent elsewhere.
 */
export function InsightCard({
  icon: IconComponent = Sparkles,
  title,
  score,
  maxScore = 100,
  scoreLabel,
  descriptors = [],
  strengthsLabel = 'Top Strengths',
  strengths = [],
  ctaLabel,
  ctaHref,
  decoration,
  className,
}: InsightCardProps) {
  const progress = Math.min(1, Math.max(0, score / maxScore));
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  return (
    <div className={cn('surface rounded-2xl p-6', className)}>
      <div className="flex items-center gap-2">
        <Icon icon={IconComponent} size="sm" className="text-clay" />
        <p className="font-display text-lg text-charcoal">{title}</p>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <div className="relative flex h-21 w-21 shrink-0 items-center justify-center">
          <svg width="84" height="84" viewBox="0 0 84 84" className="-rotate-90">
            <circle cx="42" cy="42" r={RING_RADIUS} fill="none" stroke="var(--color-sand)" strokeWidth="8" />
            <circle
              cx="42"
              cy="42"
              r={RING_RADIUS}
              fill="none"
              stroke="var(--color-olive-500)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-2xl font-semibold text-charcoal">{score}</span>
            <span className="text-[10px] text-stone">/{maxScore}</span>
          </div>
        </div>

        <div className="min-w-0">
          {scoreLabel && <p className="text-sm font-medium text-charcoal">{scoreLabel}</p>}
          {descriptors.length > 0 && <p className="text-xs text-stone">{descriptors.join(' • ')}</p>}
          {ctaLabel && ctaHref && (
            <Link
              to={ctaHref}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-clay hover:underline"
            >
              {ctaLabel} <Icon icon={ArrowRight} size="xs" />
            </Link>
          )}
        </div>
      </div>

      {strengths.length > 0 && (
        <>
          <hr className="hairline my-4" />
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-col gap-2">
              <p className="text-eyebrow">{strengthsLabel}</p>
              <div className="flex flex-wrap gap-2">
                {strengths.map((strength) => (
                  <Tag key={strength}>{strength}</Tag>
                ))}
              </div>
            </div>
            {decoration && <div className="shrink-0 opacity-70">{decoration}</div>}
          </div>
        </>
      )}
    </div>
  );
}
