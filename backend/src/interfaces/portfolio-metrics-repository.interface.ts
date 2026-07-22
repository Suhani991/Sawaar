import type { IPortfolioMetrics, PortfolioMetricsDocument } from '@models/portfolio-metrics.model';

export type PortfolioMetricsFields = Omit<IPortfolioMetrics, 'ownerId' | 'createdAt' | 'updatedAt'>;

export interface IPortfolioMetricsRepository {
  findByOwner(ownerId: string): Promise<PortfolioMetricsDocument | null>;
  upsert(ownerId: string, fields: PortfolioMetricsFields): Promise<PortfolioMetricsDocument>;
}
