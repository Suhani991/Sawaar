import { describe, it, expect, vi } from 'vitest';
import { mapWithConcurrency } from '@utils/concurrency';

describe('mapWithConcurrency', () => {
  it('preserves result order regardless of completion order', async () => {
    const delays = [30, 10, 20, 5];
    const results = await mapWithConcurrency(delays, 2, async (delay, index) => {
      await new Promise((resolve) => setTimeout(resolve, delay));
      return index;
    });
    expect(results).toEqual([0, 1, 2, 3]);
  });

  it('never runs more than `limit` callbacks concurrently', async () => {
    let active = 0;
    let maxActive = 0;
    const items = Array.from({ length: 10 }, (_, i) => i);

    await mapWithConcurrency(items, 3, async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
    });

    expect(maxActive).toBeLessThanOrEqual(3);
  });

  it('handles an empty array without error', async () => {
    const fn = vi.fn();
    const results = await mapWithConcurrency([], 5, fn);
    expect(results).toEqual([]);
    expect(fn).not.toHaveBeenCalled();
  });

  it('processes every item exactly once', async () => {
    const fn = vi.fn().mockResolvedValue('done');
    await mapWithConcurrency([1, 2, 3, 4, 5], 2, fn);
    expect(fn).toHaveBeenCalledTimes(5);
  });
});
