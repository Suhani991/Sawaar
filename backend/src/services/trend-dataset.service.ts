import type { ITrendDatasetRepository } from '@interfaces/trend-dataset-repository.interface';
import { trendDatasetRepository } from '@repositories/trend-dataset.repository';
import {
  ACTIVE_TREND_REFERENCE,
  type TrendReferenceSet,
} from '@services/ai/trendpulse/trend-reference-data';
import { logger } from '@utils/logger';

export interface TrendDatasetDto {
  version: string;
  season: string;
  currentSeasons: string[];
  dimensions: TrendReferenceSet['dimensions'];
}

/**
 * Resolves the trend reference set TrendPulse scores against.
 *
 * The built-in curated seed (services/ai/trendpulse/trend-reference-data.ts) is
 * the source of truth on a fresh database; `seed()` persists it so an admin can
 * later publish a new version without a redeploy. Reads prefer the active DB
 * document and fall back to the built-in seed, so scoring never breaks on an
 * unseeded database.
 *
 * The active set is cached in memory after first load — it changes at most once
 * per curated cycle (weeks), so re-reading it on every analysis would be pure
 * waste. `invalidateCache()` exists for when a new version is published.
 */
export class TrendDatasetService {
  private cached: TrendReferenceSet | null = null;

  constructor(private readonly datasetRepo: ITrendDatasetRepository = trendDatasetRepository) {}

  /** Idempotent — safe to call on every boot. */
  async seed(): Promise<void> {
    const existing = await this.datasetRepo.findByVersion(ACTIVE_TREND_REFERENCE.version);
    if (existing) {
      return;
    }

    await this.datasetRepo.create({
      version: ACTIVE_TREND_REFERENCE.version,
      season: ACTIVE_TREND_REFERENCE.season,
      currentSeasons: ACTIVE_TREND_REFERENCE.currentSeasons,
      dimensions: ACTIVE_TREND_REFERENCE.dimensions,
      isActive: true,
    });
    this.invalidateCache();
    logger.info('TrendPulse dataset seeded', { version: ACTIVE_TREND_REFERENCE.version });
  }

  async getActiveReference(): Promise<TrendReferenceSet> {
    if (this.cached) {
      return this.cached;
    }

    const active = await this.datasetRepo.findActive();
    const reference: TrendReferenceSet = active
      ? {
          version: active.version,
          season: active.season,
          currentSeasons: active.currentSeasons,
          dimensions: active.dimensions,
        }
      : ACTIVE_TREND_REFERENCE;

    this.cached = reference;
    return reference;
  }

  /** Powers GET /trends/latest — the curated "what's trending now" view. */
  async getLatestTrends(): Promise<TrendDatasetDto> {
    const reference = await this.getActiveReference();
    return {
      version: reference.version,
      season: reference.season,
      currentSeasons: reference.currentSeasons,
      dimensions: reference.dimensions,
    };
  }

  invalidateCache(): void {
    this.cached = null;
  }
}

export const trendDatasetService = new TrendDatasetService();
