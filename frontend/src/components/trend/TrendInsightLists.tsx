import { Badge } from '@components/ui/Badge';
import type { DimensionAnalysis, TrendElementInsight } from '@/types/trend.types';

interface InsightListsProps {
  strengths: TrendElementInsight[];
  weaknesses: TrendElementInsight[];
  recommendations: string[];
}

/**
 * Most/least trending elements and the improvement suggestions. Each item is a
 * labelled row, never color-alone — the tone is a reinforcement of the text, not
 * the only thing carrying the meaning.
 */
export function TrendInsightLists({ strengths, weaknesses, recommendations }: InsightListsProps) {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      <section>
        <h3 className="font-display text-sm text-clay">Most trending</h3>
        {strengths.length === 0 ? (
          <p className="mt-2 text-xs text-stone">No on-trend elements detected yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {strengths.map((item) => (
              <li key={`${item.dimension}-${item.label}`} className="flex items-center gap-2">
                <span aria-hidden="true" className="text-xs text-clay">
                  ✓
                </span>
                <span className="truncate text-xs capitalize text-charcoal">{item.label}</span>
                <Badge tone="neutral" className="ml-auto shrink-0 capitalize">
                  {item.dimension}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="font-display text-sm text-clay">Least trending</h3>
        {weaknesses.length === 0 ? (
          <p className="mt-2 text-xs text-stone">Nothing notably off-trend.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {weaknesses.map((item) => (
              <li key={`${item.dimension}-${item.label}`} className="flex items-center gap-2">
                <span aria-hidden="true" className="text-xs text-stone">
                  ·
                </span>
                <span className="truncate text-xs capitalize text-stone">{item.label}</span>
                <Badge tone="neutral" className="ml-auto shrink-0 capitalize">
                  {item.dimension}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="font-display text-sm text-clay">Suggestions</h3>
        <ul className="mt-3 flex flex-col gap-2">
          {recommendations.map((recommendation) => (
            <li key={recommendation} className="flex gap-2 text-xs text-charcoal">
              <span aria-hidden="true" className="text-clay">
                •
              </span>
              <span>{recommendation}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

interface DimensionCardsProps {
  dimensions: Record<string, DimensionAnalysis>;
}

const DIMENSION_LABEL: Record<string, string> = {
  style: 'Style',
  color: 'Color',
  fabric: 'Fabric',
  season: 'Season',
};

/** Per-dimension trend analysis — score, AI prose, and what's missing. */
export function TrendDimensionCards({ dimensions }: DimensionCardsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {Object.entries(dimensions).map(([key, analysis]) => (
        <div key={key} className="surface rounded-xl p-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-sm text-clay">
              {DIMENSION_LABEL[key] ?? key} analysis
            </h3>
            <span className="text-xs tabular-nums text-stone">{analysis.score}/100</span>
          </div>

          <p className="mt-2 text-xs text-stone">{analysis.summary}</p>

          {analysis.trendingElements.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1">
              {analysis.trendingElements.map((element) => (
                <Badge key={element} tone="gold" className="capitalize">
                  {element}
                </Badge>
              ))}
            </div>
          )}

          {analysis.missingElements.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1">
              <span className="text-xs text-stone">Missing</span>
              {analysis.missingElements.map((element) => (
                <Badge key={element} tone="neutral" className="capitalize">
                  {element}
                </Badge>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
