import type { ICommunityMetrics, CommunityMetricsDocument } from '@models/community-metrics.model';

export type CommunityMetricsFields = Omit<ICommunityMetrics, 'scope' | 'createdAt' | 'updatedAt'>;

export interface ICommunityMetricsRepository {
  find(): Promise<CommunityMetricsDocument | null>;
  upsert(fields: CommunityMetricsFields): Promise<CommunityMetricsDocument>;
}
