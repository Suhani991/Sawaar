import { Types } from 'mongoose';
import {
  JobApplicationModel,
  type ApplicationStatus,
  type JobApplicationDocument,
} from '@models/job-application.model';
import type {
  CreateJobApplicationInput,
  IJobApplicationRepository,
  UpdateJobApplicationStatusInput,
} from '@interfaces/job-application-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

const ALL_STATUSES: ApplicationStatus[] = [
  'applied',
  'under_review',
  'shortlisted',
  'interview_scheduled',
  'offer_extended',
  'accepted',
  'rejected',
];

export class JobApplicationRepository implements IJobApplicationRepository {
  async create(input: CreateJobApplicationInput): Promise<JobApplicationDocument> {
    return JobApplicationModel.create(input);
  }

  async findById(id: string): Promise<JobApplicationDocument | null> {
    return JobApplicationModel.findById(id);
  }

  async findByJobAndDesigner(jobId: string, designerId: string): Promise<JobApplicationDocument | null> {
    return JobApplicationModel.findOne({ jobId, designerId });
  }

  async updateStatus(
    id: string,
    input: UpdateJobApplicationStatusInput,
  ): Promise<JobApplicationDocument | null> {
    return JobApplicationModel.findByIdAndUpdate(id, { $set: input }, { new: true });
  }

  async deleteById(id: string): Promise<void> {
    await JobApplicationModel.deleteOne({ _id: id });
  }

  async listByDesigner(
    designerId: string,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<JobApplicationDocument[]> {
    const query = {
      designerId,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return JobApplicationModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async listByJob(
    jobId: string,
    status: ApplicationStatus | undefined,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<JobApplicationDocument[]> {
    const query: Record<string, unknown> = {
      jobId,
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    if (status) {
      query.status = status;
    }
    return JobApplicationModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  async countByJob(jobId: string): Promise<number> {
    return JobApplicationModel.countDocuments({ jobId });
  }

  async countByDesigner(designerId: string): Promise<number> {
    return JobApplicationModel.countDocuments({ designerId });
  }

  async countByStatusForDesigner(designerId: string): Promise<Record<ApplicationStatus, number>> {
    const base = Object.fromEntries(ALL_STATUSES.map((status) => [status, 0])) as Record<
      ApplicationStatus,
      number
    >;

    const rows = await JobApplicationModel.aggregate<{ _id: ApplicationStatus; count: number }>([
      { $match: { designerId: new Types.ObjectId(designerId) } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    for (const row of rows) {
      base[row._id] = row.count;
    }
    return base;
  }

  async listByJobIds(jobIds: string[], limit: number): Promise<JobApplicationDocument[]> {
    if (jobIds.length === 0) {
      return [];
    }
    return JobApplicationModel.find({ jobId: { $in: jobIds } })
      .sort({ createdAt: -1 })
      .limit(limit);
  }

  async countByJobIds(jobIds: string[]): Promise<number> {
    if (jobIds.length === 0) {
      return 0;
    }
    return JobApplicationModel.countDocuments({ jobId: { $in: jobIds } });
  }

  async countByJobIdsAndStatus(jobIds: string[], status: ApplicationStatus): Promise<number> {
    if (jobIds.length === 0) {
      return 0;
    }
    return JobApplicationModel.countDocuments({ jobId: { $in: jobIds }, status });
  }

  async countByStatusForJobs(jobIds: string[]): Promise<Record<ApplicationStatus, number>> {
    const base = Object.fromEntries(ALL_STATUSES.map((status) => [status, 0])) as Record<
      ApplicationStatus,
      number
    >;
    if (jobIds.length === 0) {
      return base;
    }

    const rows = await JobApplicationModel.aggregate<{ _id: ApplicationStatus; count: number }>([
      { $match: { jobId: { $in: jobIds.map((id) => new Types.ObjectId(id)) } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    for (const row of rows) {
      base[row._id] = row.count;
    }
    return base;
  }

  async topApplicantsForJobs(
    jobIds: string[],
    limit: number,
  ): Promise<Array<{ designerId: string; applicationCount: number }>> {
    if (jobIds.length === 0) {
      return [];
    }

    const rows = await JobApplicationModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { jobId: { $in: jobIds.map((id) => new Types.ObjectId(id)) } } },
      { $group: { _id: '$designerId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);

    return rows.map((row) => ({ designerId: row._id.toString(), applicationCount: row.count }));
  }

  async averageMatchScoreForJobs(jobIds: string[]): Promise<number | null> {
    if (jobIds.length === 0) {
      return null;
    }

    const [row] = await JobApplicationModel.aggregate<{ avgScore: number }>([
      {
        $match: {
          jobId: { $in: jobIds.map((id) => new Types.ObjectId(id)) },
          'matchScore.score': { $exists: true },
        },
      },
      { $group: { _id: null, avgScore: { $avg: '$matchScore.score' } } },
    ]);

    return row ? Math.round(row.avgScore) : null;
  }

  async countAll(): Promise<number> {
    return JobApplicationModel.countDocuments({});
  }
}

export const jobApplicationRepository = new JobApplicationRepository();
