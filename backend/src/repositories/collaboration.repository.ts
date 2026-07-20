import { CollaborationModel, type CollaborationDocument, type CollaborationStatus } from '@models/collaboration.model';
import type {
  CollaborationCountField,
  CollaborationListResult,
  CollaborationSort,
  CreateCollaborationInput,
  ICollaborationRepository,
  PublicCollaborationFilters,
  UpdateCollaborationInput,
} from '@interfaces/collaboration-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';

const PUBLIC_ACTIVE = { visibility: 'public', status: 'active' } as const;

const PUBLIC_ACTIVE_TOP_SKILLS_SAMPLE = 500;

export class CollaborationRepository implements ICollaborationRepository {
  async create(input: CreateCollaborationInput): Promise<CollaborationDocument> {
    return CollaborationModel.create(input);
  }

  async findById(id: string): Promise<CollaborationDocument | null> {
    return CollaborationModel.findById(id);
  }

  async updateById(id: string, input: UpdateCollaborationInput): Promise<CollaborationDocument | null> {
    return CollaborationModel.findByIdAndUpdate(id, { $set: input }, { new: true });
  }

  async deleteById(id: string): Promise<void> {
    await CollaborationModel.deleteOne({ _id: id });
  }

  async setStatus(id: string, status: CollaborationStatus): Promise<CollaborationDocument | null> {
    return CollaborationModel.findByIdAndUpdate(id, { $set: { status } }, { new: true });
  }

  async incrementCount(id: string, field: CollaborationCountField, delta: number): Promise<void> {
    await CollaborationModel.updateOne({ _id: id }, { $inc: { [field]: delta } });
  }

  async listByOwner(ownerId: string, pagination: NormalizedPagination): Promise<CollaborationListResult> {
    const query = { ownerId };
    const [items, totalItems] = await Promise.all([
      CollaborationModel.find(query).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      CollaborationModel.countDocuments(query),
    ]);
    return { items, totalItems };
  }

  async listByIds(ids: string[], pagination: NormalizedPagination): Promise<CollaborationListResult> {
    if (ids.length === 0) {
      return { items: [], totalItems: 0 };
    }
    const query = { _id: { $in: ids } };
    const [items, totalItems] = await Promise.all([
      CollaborationModel.find(query).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      CollaborationModel.countDocuments(query),
    ]);
    return { items, totalItems };
  }

  async listPublic(
    filters: PublicCollaborationFilters,
    sort: CollaborationSort,
    pagination: NormalizedPagination,
  ): Promise<CollaborationListResult> {
    const query: Record<string, unknown> = { ...PUBLIC_ACTIVE };

    if (filters.skill) {
      query.requiredSkills = filters.skill;
    }
    if (filters.category) {
      query.category = filters.category;
    }
    if (filters.projectType) {
      query.projectType = filters.projectType;
    }
    if (filters.q) {
      query.$text = { $search: filters.q };
    }

    const [items, totalItems] = await Promise.all([
      CollaborationModel.find(query)
        .sort(
          filters.q
            ? { score: { $meta: 'textScore' } }
            : sort === 'popular'
              ? { membersCount: -1, createdAt: -1 }
              : { createdAt: -1 },
        )
        .skip(pagination.skip)
        .limit(pagination.limit),
      CollaborationModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }

  async getTopRequiredSkills(limit: number): Promise<Array<{ skill: string; count: number }>> {
    const rows = await CollaborationModel.aggregate<{ _id: string; count: number }>([
      { $match: PUBLIC_ACTIVE },
      { $sort: { createdAt: -1 } },
      { $limit: PUBLIC_ACTIVE_TOP_SKILLS_SAMPLE },
      { $unwind: '$requiredSkills' },
      { $group: { _id: '$requiredSkills', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: limit },
    ]);
    return rows.map((row) => ({ skill: row._id, count: row.count }));
  }
}

export const collaborationRepository = new CollaborationRepository();
