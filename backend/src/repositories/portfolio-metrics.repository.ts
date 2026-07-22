import { PortfolioMetricsModel, type PortfolioMetricsDocument } from '@models/portfolio-metrics.model';
import type { IPortfolioMetricsRepository, PortfolioMetricsFields } from '@interfaces/portfolio-metrics-repository.interface';

export class PortfolioMetricsRepository implements IPortfolioMetricsRepository {
  async findByOwner(ownerId: string): Promise<PortfolioMetricsDocument | null> {
    return PortfolioMetricsModel.findOne({ ownerId });
  }

  async upsert(ownerId: string, fields: PortfolioMetricsFields): Promise<PortfolioMetricsDocument> {
    const updated = await PortfolioMetricsModel.findOneAndUpdate(
      { ownerId },
      { $set: fields },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!updated) {
      throw new Error('Upsert unexpectedly returned no document');
    }
    return updated;
  }
}

export const portfolioMetricsRepository = new PortfolioMetricsRepository();
