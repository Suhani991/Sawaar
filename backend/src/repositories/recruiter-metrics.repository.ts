import { RecruiterMetricsModel, type RecruiterMetricsDocument } from '@models/recruiter-metrics.model';
import type { IRecruiterMetricsRepository, RecruiterMetricsFields } from '@interfaces/recruiter-metrics-repository.interface';

export class RecruiterMetricsRepository implements IRecruiterMetricsRepository {
  async findByRecruiter(recruiterId: string): Promise<RecruiterMetricsDocument | null> {
    return RecruiterMetricsModel.findOne({ recruiterId });
  }

  async upsert(recruiterId: string, fields: RecruiterMetricsFields): Promise<RecruiterMetricsDocument> {
    const updated = await RecruiterMetricsModel.findOneAndUpdate(
      { recruiterId },
      { $set: fields },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!updated) {
      throw new Error('Upsert unexpectedly returned no document');
    }
    return updated;
  }
}

export const recruiterMetricsRepository = new RecruiterMetricsRepository();
