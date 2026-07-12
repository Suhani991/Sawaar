import { Link } from 'react-router-dom';
import { Badge } from '@components/ui/Badge';
import { Card } from '@components/ui/Card';
import { ROUTES } from '@constants/routes.constants';
import type { InterviewPriority, JobRecommendation } from '@/types/talentmatch.types';

interface CandidateCardProps {
  recommendation: JobRecommendation;
}

const PRIORITY_TONE: Record<InterviewPriority, 'success' | 'gold' | 'neutral'> = {
  high: 'success',
  medium: 'gold',
  low: 'neutral',
};

function ProgressBar({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs text-ivory-500">
        <span>{label}</span>
        <span>{value}/100</span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-obsidian-700">
        <div
          className="h-full rounded-full bg-gold-500"
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export function CandidateCard({ recommendation }: CandidateCardProps) {
  const { designer, topProject } = recommendation;

  return (
    <Card className="flex flex-col gap-4 sm:flex-row">
      {topProject?.thumbnailUrl && (
        <Link
          to={ROUTES.PORTFOLIO_DETAIL(topProject.id)}
          className="block h-32 w-full shrink-0 overflow-hidden rounded-xl bg-obsidian-700 sm:h-auto sm:w-32"
        >
          <img
            src={topProject.thumbnailUrl}
            alt={topProject.title}
            className="h-full w-full object-cover"
          />
        </Link>
      )}

      <div className="flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              {recommendation.rank !== null && (
                <span className="text-xs text-ivory-600">#{recommendation.rank}</span>
              )}
              <Link
                to={ROUTES.PROFILE_BY_USERNAME(designer.username)}
                className="font-display text-lg text-ivory-50 hover:text-gold-400"
              >
                {designer.displayName}
              </Link>
              <Badge tone={PRIORITY_TONE[recommendation.interviewPriority]} className="capitalize">
                {recommendation.interviewPriority} priority
              </Badge>
            </div>
            {designer.headline && <p className="text-xs text-ivory-500">{designer.headline}</p>}
          </div>

          <div className="text-right">
            <p className="font-display text-2xl text-gold-400">{recommendation.score}%</p>
            <p className="text-xs text-ivory-600">{recommendation.confidence}% confidence</p>
          </div>
        </div>

        <p className="mt-3 text-sm text-ivory-200">{recommendation.summary}</p>

        {recommendation.reasons.length > 0 && (
          <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-ivory-400">
            {recommendation.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <ProgressBar value={recommendation.portfolioStrength} label="Portfolio strength" />
          <ProgressBar value={recommendation.deterministicScore} label="Deterministic score" />
        </div>

        {recommendation.matchedSkills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {recommendation.matchedSkills.map((skill) => (
              <Badge key={skill} tone="gold">
                {skill}
              </Badge>
            ))}
          </div>
        )}

        {recommendation.missingSkills.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-ivory-600">Missing</span>
            {recommendation.missingSkills.map((skill) => (
              <Badge key={skill} tone="danger">
                {skill}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
