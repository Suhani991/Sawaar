import { TREND_FACTOR_WEIGHTS } from '@sawaar/shared';
import type { TrendReferenceSet } from '@services/ai/trendpulse/trend-reference-data';
import { clamp } from '@utils/math';
import { normalizeTag as normalize } from '@utils/text';

/**
 * TrendPulse's deterministic trend-alignment engine — a pure function, zero
 * I/O, fully reproducible. Per docs/BACKEND_SPEC.md § 4.2 this is the auditable
 * half of the hybrid model: the AI layer only ever *adjusts* this score within
 * a bounded range and adds prose. It measures how closely a portfolio's
 * aggregated StyleSense signals align with the current curated trend set.
 *
 * Every trend element carries a `weight` ∈ [0,1] ("how hot right now"), so a
 * portfolio dominated by red-hot elements scores higher than one dominated by
 * fading ones. Per-dimension alignment is a *prevalence-weighted* average trend
 * heat: Σ(count·weight) / Σ(count) — a fading element that appears in every
 * project still drags the score, a hot element in one project barely lifts it.
 *
 * Weights sum to exactly 100:
 *   Style        22   Color     18   Garment    15   Fabric   15
 *   Pattern       8   Season     7   Occasion    5
 *   Diversity     5 (breadth)    Consistency 5 (focus)
 */
export interface DimensionSignal {
  /** Normalized-or-raw label; matching lowercases + trims internally. */
  label: string;
  /** How many portfolio images carry this element (prevalence weight). */
  count: number;
}

export interface PortfolioSignals {
  styles: DimensionSignal[];
  colors: DimensionSignal[];
  garmentTypes: DimensionSignal[];
  fabrics: DimensionSignal[];
  patterns: DimensionSignal[];
  occasions: DimensionSignal[];
  seasons: DimensionSignal[];
  categories: DimensionSignal[];
  totalImages: number;
  projectCount: number;
}

export interface ScoreBreakdown {
  style: number;
  color: number;
  garmentType: number;
  fabric: number;
  pattern: number;
  season: number;
  occasion: number;
  diversity: number;
  consistency: number;
}

export interface ElementInsight {
  label: string;
  dimension: string;
  trendWeight: number;
}

export interface DimensionAnalysis {
  score: number;
  trendingElements: string[];
  missingElements: string[];
}

export interface DistributionSlice {
  label: string;
  percentage: number;
}

export interface TrendScoringResult {
  deterministicScore: number;
  breakdown: ScoreBreakdown;
  strengths: ElementInsight[];
  weaknesses: ElementInsight[];
  /** High-weight trends absent from the portfolio, per dimension — feeds recommendations. */
  missingTrends: ElementInsight[];
  dimensionAnalyses: {
    style: DimensionAnalysis;
    color: DimensionAnalysis;
    fabric: DimensionAnalysis;
    season: DimensionAnalysis;
  };
  colorDistribution: DistributionSlice[];
  categoryDistribution: DistributionSlice[];
  fabricDistribution: DistributionSlice[];
  seasonDistribution: DistributionSlice[];
  /** 0-100 — how much signal was available to judge from; tempers confidence. */
  dataCompleteness: number;
}

/**
 * Single source of truth, shared with the frontend dashboard (which renders each
 * factor's bar against the same maximum) — see @sawaar/shared. Sums to 100.
 */
const WEIGHTS = TREND_FACTOR_WEIGHTS;

const DIVERSITY_TARGET_ELEMENTS = 18;
const HIGH_TREND_THRESHOLD = 0.8;
const LOW_TREND_THRESHOLD = 0.5;
const MAX_INSIGHTS = 6;
const MAX_DISTRIBUTION_SLICES = 6;

/** Map of normalized trend label → weight, for one dataset dimension. */
type TrendWeightMap = Map<string, number>;

function toWeightMap(elements: { label: string; weight: number }[]): TrendWeightMap {
  const map: TrendWeightMap = new Map();
  for (const element of elements) {
    map.set(normalize(element.label), element.weight);
  }
  return map;
}

interface DimensionAlignment {
  /** 0-1 prevalence-weighted average trend heat. */
  ratio: number;
  matched: ElementInsight[];
  /** Portfolio elements present but not (strongly) trending. */
  weak: ElementInsight[];
}

function alignDimension(
  signals: DimensionSignal[],
  trends: TrendWeightMap,
  dimension: string,
): DimensionAlignment {
  let weightedSum = 0;
  let countSum = 0;
  const matched: ElementInsight[] = [];
  const weak: ElementInsight[] = [];

  for (const signal of signals) {
    const key = normalize(signal.label);
    if (!key || signal.count <= 0) {
      continue;
    }
    const trendWeight = trends.get(key) ?? 0;
    weightedSum += signal.count * trendWeight;
    countSum += signal.count;

    if (trendWeight >= LOW_TREND_THRESHOLD) {
      matched.push({ label: signal.label, dimension, trendWeight });
    } else {
      weak.push({ label: signal.label, dimension, trendWeight });
    }
  }

  const ratio = countSum === 0 ? 0 : weightedSum / countSum;
  return { ratio, matched, weak };
}

/** High-weight trends the portfolio lacks entirely in a dimension. */
function missingTrendsFor(
  signals: DimensionSignal[],
  trendElements: { label: string; weight: number }[],
  dimension: string,
): ElementInsight[] {
  const present = new Set(signals.filter((s) => s.count > 0).map((s) => normalize(s.label)));
  return trendElements
    .filter((element) => element.weight >= HIGH_TREND_THRESHOLD && !present.has(normalize(element.label)))
    .map((element) => ({ label: element.label, dimension, trendWeight: element.weight }));
}

function seasonRelevance(seasons: DimensionSignal[], currentSeasons: string[]): number {
  const current = new Set(currentSeasons.map(normalize));
  let matchCount = 0;
  let totalCount = 0;
  for (const signal of seasons) {
    if (signal.count <= 0) {
      continue;
    }
    totalCount += signal.count;
    if (current.has(normalize(signal.label))) {
      matchCount += signal.count;
    }
  }
  return totalCount === 0 ? 0 : matchCount / totalCount;
}

/** Breadth: distinct elements spanned across all style-defining dimensions. */
function diversityRatio(signals: PortfolioSignals): number {
  const distinct = new Set<string>();
  for (const dim of [
    signals.styles,
    signals.colors,
    signals.garmentTypes,
    signals.fabrics,
    signals.patterns,
    signals.occasions,
  ]) {
    for (const s of dim) {
      if (s.count > 0) {
        distinct.add(`${normalize(s.label)}`);
      }
    }
  }
  return clamp(distinct.size / DIVERSITY_TARGET_ELEMENTS, 0, 1);
}

/** Focus: how concentrated the portfolio is around its dominant style + color. */
function consistencyRatio(signals: PortfolioSignals): number {
  function topShare(dim: DimensionSignal[]): number | null {
    const total = dim.reduce((sum, s) => sum + Math.max(0, s.count), 0);
    if (total === 0) {
      return null;
    }
    const top = Math.max(...dim.map((s) => Math.max(0, s.count)));
    return top / total;
  }

  const shares = [topShare(signals.styles), topShare(signals.colors)].filter(
    (v): v is number => v !== null,
  );
  if (shares.length === 0) {
    return 0;
  }
  return shares.reduce((sum, v) => sum + v, 0) / shares.length;
}

function toDistribution(signals: DimensionSignal[]): DistributionSlice[] {
  const total = signals.reduce((sum, s) => sum + Math.max(0, s.count), 0);
  if (total === 0) {
    return [];
  }
  return [...signals]
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_DISTRIBUTION_SLICES)
    .map((s) => ({ label: s.label, percentage: Math.round((s.count / total) * 100) }));
}

function computeDataCompleteness(signals: PortfolioSignals): number {
  const present = [
    signals.totalImages > 0,
    signals.styles.length > 0,
    signals.colors.length > 0,
    signals.fabrics.length > 0,
    signals.garmentTypes.length > 0,
    signals.seasons.length > 0,
  ].filter(Boolean).length;
  return Math.round((present / 6) * 100);
}

function dimensionAnalysis(
  alignment: DimensionAlignment,
  missing: ElementInsight[],
): DimensionAnalysis {
  return {
    score: Math.round(alignment.ratio * 100),
    trendingElements: alignment.matched.map((m) => m.label),
    missingElements: missing.map((m) => m.label),
  };
}

export function computeTrendScore(
  signals: PortfolioSignals,
  reference: TrendReferenceSet,
): TrendScoringResult {
  const dims = reference.dimensions;

  const styleAlign = alignDimension(signals.styles, toWeightMap(dims.styles), 'style');
  const colorAlign = alignDimension(signals.colors, toWeightMap(dims.colors), 'color');
  const garmentAlign = alignDimension(signals.garmentTypes, toWeightMap(dims.garmentTypes), 'garment');
  const fabricAlign = alignDimension(signals.fabrics, toWeightMap(dims.fabrics), 'fabric');
  const patternAlign = alignDimension(signals.patterns, toWeightMap(dims.patterns), 'pattern');
  const occasionAlign = alignDimension(signals.occasions, toWeightMap(dims.occasions), 'occasion');

  const seasonRatio = seasonRelevance(signals.seasons, reference.currentSeasons);
  const diversity = diversityRatio(signals);
  const consistency = consistencyRatio(signals);

  const breakdown: ScoreBreakdown = {
    style: Math.round(styleAlign.ratio * WEIGHTS.style),
    color: Math.round(colorAlign.ratio * WEIGHTS.color),
    garmentType: Math.round(garmentAlign.ratio * WEIGHTS.garmentType),
    fabric: Math.round(fabricAlign.ratio * WEIGHTS.fabric),
    pattern: Math.round(patternAlign.ratio * WEIGHTS.pattern),
    season: Math.round(seasonRatio * WEIGHTS.season),
    occasion: Math.round(occasionAlign.ratio * WEIGHTS.occasion),
    diversity: Math.round(diversity * WEIGHTS.diversity),
    consistency: Math.round(consistency * WEIGHTS.consistency),
  };

  const deterministicScore = clamp(
    Object.values(breakdown).reduce((sum, value) => sum + value, 0),
    0,
    100,
  );

  const allMatched = [
    ...styleAlign.matched,
    ...colorAlign.matched,
    ...garmentAlign.matched,
    ...fabricAlign.matched,
    ...patternAlign.matched,
    ...occasionAlign.matched,
  ].sort((a, b) => b.trendWeight - a.trendWeight);

  const allWeak = [
    ...styleAlign.weak,
    ...colorAlign.weak,
    ...garmentAlign.weak,
    ...fabricAlign.weak,
    ...patternAlign.weak,
    ...occasionAlign.weak,
  ].sort((a, b) => a.trendWeight - b.trendWeight);

  const missingTrends = [
    ...missingTrendsFor(signals.styles, dims.styles, 'style'),
    ...missingTrendsFor(signals.colors, dims.colors, 'color'),
    ...missingTrendsFor(signals.garmentTypes, dims.garmentTypes, 'garment'),
    ...missingTrendsFor(signals.fabrics, dims.fabrics, 'fabric'),
  ].sort((a, b) => b.trendWeight - a.trendWeight);

  return {
    deterministicScore,
    breakdown,
    strengths: allMatched.slice(0, MAX_INSIGHTS),
    weaknesses: allWeak.slice(0, MAX_INSIGHTS),
    missingTrends: missingTrends.slice(0, MAX_INSIGHTS),
    dimensionAnalyses: {
      style: dimensionAnalysis(styleAlign, missingTrendsFor(signals.styles, dims.styles, 'style')),
      color: dimensionAnalysis(colorAlign, missingTrendsFor(signals.colors, dims.colors, 'color')),
      fabric: dimensionAnalysis(fabricAlign, missingTrendsFor(signals.fabrics, dims.fabrics, 'fabric')),
      season: {
        score: Math.round(seasonRatio * 100),
        trendingElements: signals.seasons
          .filter((s) => s.count > 0 && reference.currentSeasons.map(normalize).includes(normalize(s.label)))
          .map((s) => s.label),
        missingElements: reference.currentSeasons.filter(
          (cs) => !signals.seasons.some((s) => s.count > 0 && normalize(s.label) === normalize(cs)),
        ),
      },
    },
    colorDistribution: toDistribution(signals.colors),
    categoryDistribution: toDistribution(signals.categories),
    fabricDistribution: toDistribution(signals.fabrics),
    seasonDistribution: toDistribution(signals.seasons),
    dataCompleteness: computeDataCompleteness(signals),
  };
}

export function trendBand(score: number): 'strong' | 'moderate' | 'emerging' {
  if (score >= 75) {
    return 'strong';
  }
  if (score >= 50) {
    return 'moderate';
  }
  return 'emerging';
}
