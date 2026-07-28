import { Sparkles } from 'lucide-react';
import { Card } from '@components/ui/Card';
import { Icon } from '@design-system/components';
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
      <h2 className="flex items-center gap-2 font-display text-lg text-charcoal">
        <Icon icon={Sparkles} size="sm" className="text-clay" /> AI Insights
      </h2>
      {insights.length === 0 ? (
        <p className="mt-3 text-sm text-stone">No insights yet — check back once there's more activity to learn from.</p>
      ) : (
        <ul className="mt-4 divide-y divide-beige">
          {insights.map((insight) => (
            <li key={insight.id} className="flex items-start gap-2.5 py-2.5 text-sm text-charcoal first:pt-0 last:pb-0">
              <span
                className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: TONE_DOT[insight.tone] }}
                aria-hidden="true"
              />
              {insight.message}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
