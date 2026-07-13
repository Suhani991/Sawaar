/**
 * TrendPulse's scoring weights — the maximum points each factor can contribute,
 * summing to exactly 100.
 *
 * This lives in the shared package because BOTH sides need it and they must
 * never disagree: the backend engine (services/trendpulse/scoring.ts) uses each
 * value as the factor's cap when scoring, and the frontend dashboard uses the
 * same value as the bar's maximum when rendering the breakdown. Duplicating
 * them by hand meant a rebalance on one side would silently render every bar
 * against a stale maximum — wrong output, no error, no failing test.
 */
export const TREND_FACTOR_WEIGHTS = {
  style: 22,
  color: 18,
  garmentType: 15,
  fabric: 15,
  pattern: 8,
  season: 7,
  occasion: 5,
  diversity: 5,
  consistency: 5,
} as const;

export type TrendFactorKey = keyof typeof TREND_FACTOR_WEIGHTS;

/** Human labels for the factors, so the dashboard doesn't invent its own. */
export const TREND_FACTOR_LABELS: Record<TrendFactorKey, string> = {
  style: 'Style',
  color: 'Color',
  garmentType: 'Garment',
  fabric: 'Fabric',
  pattern: 'Pattern',
  season: 'Season',
  occasion: 'Occasion',
  diversity: 'Diversity',
  consistency: 'Consistency',
};
