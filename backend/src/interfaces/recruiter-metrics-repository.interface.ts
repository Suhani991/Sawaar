import type { IRecruiterMetrics, RecruiterMetricsDocument } from '@models/recruiter-metrics.model';

export type RecruiterMetricsFields = Omit<IRecruiterMetrics, 'recruiterId' | 'createdAt' | 'updatedAt'>;

export interface IRecruiterMetricsRepository {
  findByRecruiter(recruiterId: string): Promise<RecruiterMetricsDocument | null>;
  upsert(recruiterId: string, fields: RecruiterMetricsFields): Promise<RecruiterMetricsDocument>;
}
