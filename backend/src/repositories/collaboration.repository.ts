import { Types } from 'mongoose';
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
import { PUBLIC_MODERATION_FILTER, type ModerationStatus } from '@models/moderation-status';

const PUBLIC_ACTIVE = { visibility: 'public', status: 'active', ...PUBLIC_MODERATION_FILTER } as const;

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
    if (filters.hasOpenPositions) {
      query.$expr = { $lt: ['$membersCount', '$maxTeamSize'] };
    }
    if (filters.startingAfter) {
      query['timeline.startDate'] = { $gte: filters.startingAfter };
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

  async recommendForSkills(skills: string[], excludeOwnerId: string, limit: number): Promise<CollaborationDocument[]> {
    if (skills.length === 0) {
      return [];
    }
    const rows = await CollaborationModel.aggregate<{ _id: Types.ObjectId }>([
      {
        $match: {
          ...PUBLIC_ACTIVE,
          ownerId: { $ne: new Types.ObjectId(excludeOwnerId) },
          requiredSkills: { $in: skills },
        },
      },
      { $addFields: { overlapCount: { $size: { $setIntersection: ['$requiredSkills', skills] } } } },
      { $sort: { overlapCount: -1, createdAt: -1 } },
      { $limit: limit },
      { $project: { _id: 1 } },
    ]);
    const ids = rows.map((row) => row._id);
    const docs = await CollaborationModel.find({ _id: { $in: ids } });
    // Aggregation doesn't preserve $limit-stage order once re-fetched via find() — restore the overlap-ranked order.
    const byId = new Map(docs.map((doc) => [doc.id as string, doc]));
    return ids.map((id) => byId.get(id.toString())).filter((doc): doc is CollaborationDocument => Boolean(doc));
  }

  async setModerationStatus(id: string, status: ModerationStatus): Promise<void> {
    await CollaborationModel.updateOne({ _id: id }, { $set: { moderationStatus: status } });
  }

  async countAll(): Promise<number> {
    return CollaborationModel.countDocuments({});
  }
}

export const collaborationRepository = new CollaborationRepository();
