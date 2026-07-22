/** Rounds to 2 decimal places — the precision every Analytics rate/percentage field is stored/returned at. */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Percentage change from `previous` to `current`, or `null` when there is no
 * meaningful baseline (previous === 0) — a metric going from 0 to N isn't a
 * "growth rate," it's a first occurrence. Callers/InsightGeneratorService
 * render `null` as "new this period" rather than a fabricated percentage.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) {
    return current === 0 ? 0 : null;
  }
  return round2(((current - previous) / previous) * 100);
}
