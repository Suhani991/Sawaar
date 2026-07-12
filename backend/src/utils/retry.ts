export interface RetryOptions {
  retries: number;
  baseDelayMs: number;
}

/** Generic exponential-backoff retry — used by AIAnalysisService so a transient
 *  Gemini timeout/500 doesn't immediately mark an upload's analysis as failed. */
export async function withRetry<T>(fn: () => Promise<T>, options: RetryOptions): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= options.retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < options.retries) {
        const delay = options.baseDelayMs * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError;
}
