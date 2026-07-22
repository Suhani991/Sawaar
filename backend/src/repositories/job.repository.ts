import { JobModel, type JobDocument, type JobStatus } from '@models/job.model';
import type {
  CreateJobInput,
  IJobRepository,
  JobCountField,
  JobListResult,
  PublicJobFilters,
  UpdateJobInput,
} from '@interfaces/job-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';

export class JobRepository implements IJobRepository {
  async create(input: CreateJobInput): Promise<JobDocument> {
    return JobModel.create(input);
  }

  async findById(id: string): Promise<JobDocument | null> {
    return JobModel.findById(id);
  }

  async updateById(id: string, input: UpdateJobInput): Promise<JobDocument | null> {
    return JobModel.findByIdAndUpdate(id, { $set: input }, { new: true });
  }

  async deleteById(id: string): Promise<void> {
    await JobModel.deleteOne({ _id: id });
  }

  async listByRecruiter(
    recruiterId: string,
    pagination: NormalizedPagination,
  ): Promise<JobListResult> {
    const query = { recruiterId };

    const [items, totalItems] = await Promise.all([
      JobModel.find(query).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      JobModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }

  async incrementCount(id: string, field: JobCountField, delta: number): Promise<void> {
    await JobModel.updateOne({ _id: id }, { $inc: { [field]: delta } });
  }

  async setStatus(id: string, status: JobStatus): Promise<JobDocument | null> {
    return JobModel.findByIdAndUpdate(id, { $set: { status } }, { new: true });
  }

  async listAllByRecruiter(recruiterId: string): Promise<JobDocument[]> {
    return JobModel.find({ recruiterId }).sort({ createdAt: -1 }).limit(500);
  }

  async listPublic(
    filters: PublicJobFilters,
    pagination: NormalizedPagination,
  ): Promise<JobListResult> {
    // 'open' only — archived/draft/closed postings never appear on the public board.
    const query: Record<string, unknown> = { status: 'open' };

    if (filters.skill) {
      query.requiredSkills = filters.skill;
    }
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.type) {
      query.type = filters.type;
    }
    if (filters.experienceLevel) {
      query.experienceLevel = filters.experienceLevel;
    }
    if (filters.city) {
      query['location.city'] = filters.city;
    }
    if (filters.remote !== undefined) {
      query['location.remote'] = filters.remote;
    }
    if (filters.minSalary !== undefined) {
      query['salaryRange.max'] = { $gte: filters.minSalary };
    }
    if (filters.maxSalary !== undefined) {
      query['salaryRange.min'] = { $lte: filters.maxSalary };
    }
    if (filters.q) {
      query.$text = { $search: filters.q };
    }

    const [items, totalItems] = await Promise.all([
      JobModel.find(query)
        .sort(filters.q ? { score: { $meta: 'textScore' } } : { createdAt: -1 })
        .skip(pagination.skip)
        .limit(pagination.limit),
      JobModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }
}

export const jobRepository = new JobRepository();
