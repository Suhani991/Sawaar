import { Card } from '@components/ui/Card';
import { CHART_STATUS } from '@components/analytics/chartTheme';
import type { Insight } from '@/types/analytics.types';

const TONE_DOT: Record<Insight['tone'], string> = {
  positive: CHART_STATUS.positive,
  negative: CHART_STATUS.negative,
  neutral: CHART_STATUS.neutral,
};

/** Renders InsightGeneratorService's plain-English sentences — a small colored status dot (never color-alone; the sentence itself carries the meaning) plus the message. */
export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <Card>
      <h2 className="font-display text-lg text-gold-400">AI Insights</h2>
      <ul className="mt-3 flex flex-col gap-2.5">
        {insights.map((insight) => (
          <li key={insight.id} className="flex items-start gap-2.5 text-sm text-ivory-200">
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: TONE_DOT[insight.tone] }}
              aria-hidden="true"
            />
            {insight.message}
          </li>
        ))}
      </ul>
    </Card>
  );
}
