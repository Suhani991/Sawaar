import type { AnalyticsPeriod } from '@models/analytics-snapshot.model';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Start of the UTC day containing `date`. */
function startOfDayUtc(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Start of the ISO week (Monday) containing `date`, UTC. */
function startOfWeekUtc(date: Date): Date {
  const day = startOfDayUtc(date);
  const weekday = day.getUTCDay(); // 0 = Sunday
  const diffToMonday = weekday === 0 ? 6 : weekday - 1;
  return new Date(day.getTime() - diffToMonday * MS_PER_DAY);
}

/** Start of the UTC calendar month containing `date`. */
function startOfMonthUtc(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

/** The bucket boundary a given instant falls into for `period` — the AnalyticsSnapshot lookup/upsert key. */
export function periodStartFor(period: AnalyticsPeriod, date: Date = new Date()): Date {
  switch (period) {
    case 'day':
      return startOfDayUtc(date);
    case 'week':
      return startOfWeekUtc(date);
    case 'month':
      return startOfMonthUtc(date);
  }
}

/** The instant a bucket ends (exclusive) — used to decide whether a bucket is "closed" (permanently fresh) or still in progress. */
export function periodEndFor(period: AnalyticsPeriod, periodStart: Date): Date {
  switch (period) {
    case 'day':
      return new Date(periodStart.getTime() + MS_PER_DAY);
    case 'week':
      return new Date(periodStart.getTime() + 7 * MS_PER_DAY);
    case 'month': {
      const next = new Date(periodStart);
      next.setUTCMonth(next.getUTCMonth() + 1);
      return next;
    }
  }
}

/** The `count` most recent bucket-start dates for `period`, oldest first — the trailing window a chart requests. */
export function trailingPeriodStarts(period: AnalyticsPeriod, count: number, now: Date = new Date()): Date[] {
  const current = periodStartFor(period, now);
  const starts: Date[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    if (period === 'day') {
      starts.push(new Date(current.getTime() - i * MS_PER_DAY));
    } else if (period === 'week') {
      starts.push(new Date(current.getTime() - i * 7 * MS_PER_DAY));
    } else {
      const d = new Date(current);
      d.setUTCMonth(d.getUTCMonth() - i);
      starts.push(d);
    }
  }
  return starts;
}
