import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, InsightCard, Skeleton } from '@design-system/components';
import { trendApi } from '@/api/trend.api';
import { ROUTES } from '@constants/routes.constants';
import type { TrendReport } from '@/types/trend.types';

const BAND_LABEL: Record<TrendReport['band'], string> = {
  strong: 'Strong',
  moderate: 'Moderate',
  emerging: 'Emerging',
};

/**
 * A designer's TrendPulse score, presented as a premium assistant card
 * rather than a technical dashboard — AI is a supporting feature here, not
 * the page's focus. Designer-only, mirroring the `/trends` route's own
 * `roles={['designer']}` gate.
 */
export function AiInsightsSection() {
  const navigate = useNavigate();
  const [report, setReport] = useState<TrendReport | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    trendApi
      .getReport()
      .then((result) => {
        if (!cancelled) setReport(result);
      })
      .catch(() => {
        if (!cancelled) setReport(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (report === undefined) {
    return <Skeleton className="h-48 w-full rounded-2xl" />;
  }

  if (report === null) {
    return (
      <div className="surface flex h-full flex-col items-start gap-3 rounded-2xl p-6">
        <p className="font-display text-lg text-charcoal">AI Style Insight</p>
        <p className="text-sm text-stone">
          Run your first TrendPulse analysis to see how your work reads against this season&rsquo;s trends.
        </p>
        <Button variant="secondary" onClick={() => navigate(ROUTES.TRENDS)}>
          Discover Your Style Score
        </Button>
      </div>
    );
  }

  return (
    <InsightCard
      title="AI Style Insight"
      score={report.overallScore}
      scoreLabel="Your Style Score"
      descriptors={[BAND_LABEL[report.band]]}
      strengths={report.strengths.slice(0, 3).map((s) => s.label)}
      ctaLabel="View Full Report"
      ctaHref={ROUTES.TRENDS}
    />
  );
}
