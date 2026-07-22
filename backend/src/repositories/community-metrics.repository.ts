import { CommunityMetricsModel, type CommunityMetricsDocument } from '@models/community-metrics.model';
import type { ICommunityMetricsRepository, CommunityMetricsFields } from '@interfaces/community-metrics-repository.interface';

export class CommunityMetricsRepository implements ICommunityMetricsRepository {
  async find(): Promise<CommunityMetricsDocument | null> {
    return CommunityMetricsModel.findOne({ scope: 'platform' });
  }

  async upsert(fields: CommunityMetricsFields): Promise<CommunityMetricsDocument> {
    const updated = await CommunityMetricsModel.findOneAndUpdate(
      { scope: 'platform' },
      { $set: fields },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!updated) {
      throw new Error('Upsert unexpectedly returned no document');
    }
    return updated;
  }
}

export const communityMetricsRepository = new CommunityMetricsRepository();
