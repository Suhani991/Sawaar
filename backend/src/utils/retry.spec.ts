import { describe, it, expect, vi } from 'vitest';
import { withRetry } from '@utils/retry';

describe('withRetry', () => {
  it('returns the result on the first success without retrying', async () => {
    const fn = vi.fn().mockResolvedValue('ok');
    const result = await withRetry(fn, { retries: 2, baseDelayMs: 0 });

    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledOnce();
  });

  it('retries up to the configured count and succeeds on a later attempt', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('transient'))
      .mockRejectedValueOnce(new Error('transient'))
      .mockResolvedValue('recovered');

    const result = await withRetry(fn, { retries: 2, baseDelayMs: 0 });

    expect(result).toBe('recovered');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws the last error once retries are exhausted', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('permanent failure'));

    await expect(withRetry(fn, { retries: 2, baseDelayMs: 0 })).rejects.toThrow(
      'permanent failure',
    );
    expect(fn).toHaveBeenCalledTimes(3); // initial attempt + 2 retries
  });

  it('makes exactly one attempt when retries is 0', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('fails once'));

    await expect(withRetry(fn, { retries: 0, baseDelayMs: 0 })).rejects.toThrow('fails once');
    expect(fn).toHaveBeenCalledOnce();
  });
});
