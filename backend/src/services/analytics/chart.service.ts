import type { IRankedTerm } from '@models/recruiter-metrics.model';
import type { IGrowthPoint } from '@models/community-metrics.model';
import type { ActivityPoint } from '@services/analytics/designer-analytics.service';

export interface ChartPoint {
  label: string;
  value: number;
}

export interface MultiSeriesChart {
  labels: string[];
  series: Array<{ name: string; data: number[] }>;
}

function dateLabel(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Pure formatting layer between the Analytics DTOs (whose shapes are
 * optimized for storage/reuse — a `metrics` bag, a `{term, count}[]` list)
 * and whatever a frontend charting library needs (label/value pairs, or a
 * shared label axis with parallel series). No I/O, no aggregation — every
 * number here was already computed by `MetricsAggregatorService`/the
 * Designer/Recruiter/Community analytics services; this just reshapes it.
 */
export class ChartService {
  /** A single line/bar series from one field of a trailing `ActivityPoint[]` — e.g. "portfolio views over the last 8 weeks." */
  toLineSeries(points: ActivityPoint[], field: string): ChartPoint[] {
    return points.map((point) => ({ label: dateLabel(point.periodStart), value: point.metrics[field] ?? 0 }));
  }

  /** Several fields of the same `ActivityPoint[]` plotted on one shared label axis — e.g. likes+comments+shares over time. */
  toMultiLineSeries(points: ActivityPoint[], fields: Array<{ field: string; name: string }>): MultiSeriesChart {
    return {
      labels: points.map((point) => dateLabel(point.periodStart)),
      series: fields.map(({ field, name }) => ({
        name,
        data: points.map((point) => point.metrics[field] ?? 0),
      })),
    };
  }

  /** A ranked `{term, count}` list (topSkills, popularCategories, trendingColors, ...) as pie/bar slices. */
  toRankedChart(terms: IRankedTerm[]): ChartPoint[] {
    return terms.map((term) => ({ label: term.term, value: term.count }));
  }

  /** The community growth curve — cumulative user count over trailing weeks. */
  toGrowthSeries(points: IGrowthPoint[]): ChartPoint[] {
    return points.map((point) => ({ label: dateLabel(point.periodStart), value: point.cumulativeUsers }));
  }

  /** A single 0–100 rate/percentage as a progress-ring-ready value — clamped defensively since callers may pass a raw division result. */
  toProgressRing(value: number): { value: number; max: 100 } {
    return { value: Math.min(100, Math.max(0, value)), max: 100 };
  }
}

export const chartService = new ChartService();
