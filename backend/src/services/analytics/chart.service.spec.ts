import { describe, it, expect } from 'vitest';
import { ChartService } from '@services/analytics/chart.service';
import type { ActivityPoint } from '@services/analytics/designer-analytics.service';

const service = new ChartService();

describe('ChartService.toLineSeries', () => {
  it('extracts one field from each ActivityPoint into label/value pairs', () => {
    const points: ActivityPoint[] = [
      { periodStart: new Date('2026-01-01'), metrics: { totalLikes: 5, totalComments: 1 } },
      { periodStart: new Date('2026-01-08'), metrics: { totalLikes: 8, totalComments: 2 } },
    ];

    const result = service.toLineSeries(points, 'totalLikes');

    expect(result).toEqual([
      { label: '2026-01-01', value: 5 },
      { label: '2026-01-08', value: 8 },
    ]);
  });

  it('defaults a missing field to 0 rather than undefined', () => {
    const points: ActivityPoint[] = [{ periodStart: new Date('2026-01-01'), metrics: {} }];
    const result = service.toLineSeries(points, 'totalShares');
    expect(result).toEqual([{ label: '2026-01-01', value: 0 }]);
  });
});

describe('ChartService.toMultiLineSeries', () => {
  it('shares one label axis across every requested field', () => {
    const points: ActivityPoint[] = [
      { periodStart: new Date('2026-01-01'), metrics: { totalLikes: 5, totalComments: 1 } },
    ];

    const result = service.toMultiLineSeries(points, [
      { field: 'totalLikes', name: 'Likes' },
      { field: 'totalComments', name: 'Comments' },
    ]);

    expect(result.labels).toEqual(['2026-01-01']);
    expect(result.series).toEqual([
      { name: 'Likes', data: [5] },
      { name: 'Comments', data: [1] },
    ]);
  });
});

describe('ChartService.toRankedChart', () => {
  it('converts {term,count} rows into {label,value} slices', () => {
    const result = service.toRankedChart([{ term: 'Bridal', count: 9 }]);
    expect(result).toEqual([{ label: 'Bridal', value: 9 }]);
  });
});

describe('ChartService.toGrowthSeries', () => {
  it('plots cumulativeUsers over time', () => {
    const result = service.toGrowthSeries([
      { periodStart: new Date('2026-01-01'), newUsers: 2, cumulativeUsers: 10 },
    ]);
    expect(result).toEqual([{ label: '2026-01-01', value: 10 }]);
  });
});

describe('ChartService.toProgressRing', () => {
  it('clamps a value to the 0-100 range', () => {
    expect(service.toProgressRing(150)).toEqual({ value: 100, max: 100 });
    expect(service.toProgressRing(-5)).toEqual({ value: 0, max: 100 });
    expect(service.toProgressRing(42)).toEqual({ value: 42, max: 100 });
  });
});
