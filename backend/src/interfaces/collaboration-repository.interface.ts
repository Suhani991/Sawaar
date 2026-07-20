import type {
  CollaborationDocument,
  CollaborationStatus,
  CollaborationVisibility,
  IReferenceImage,
  ITimeline,
  ProjectType,
} from '@models/collaboration.model';
import type { NormalizedPagination } from '@utils/pagination';

export interface CreateCollaborationInput {
  ownerId: string;
  title: string;
  description: string;
  moodBoardUrl?: string;
  moodBoardPublicId?: string;
  referenceImages?: IReferenceImage[];
  requiredSkills?: string[];
  category: string;
  projectType?: ProjectType;
  timeline?: Partial<ITimeline>;
  expectedDeliverables?: string[];
  visibility?: CollaborationVisibility;
  maxTeamSize?: number;
}

export type UpdateCollaborationInput = Partial<Omit<CreateCollaborationInput, 'ownerId'>>;

export interface PublicCollaborationFilters {
  q?: string;
  skill?: string;
  category?: string;
  projectType?: ProjectType;
}

export type CollaborationSort = 'newest' | 'popular';

export interface CollaborationListResult {
  items: CollaborationDocument[];
  totalItems: number;
}

export type CollaborationCountField = 'membersCount';

export interface ICollaborationRepository {
  create(input: CreateCollaborationInput): Promise<CollaborationDocument>;
  findById(id: string): Promise<CollaborationDocument | null>;
  updateById(id: string, input: UpdateCollaborationInput): Promise<CollaborationDocument | null>;
  deleteById(id: string): Promise<void>;
  setStatus(id: string, status: CollaborationStatus): Promise<CollaborationDocument | null>;
  incrementCount(id: string, field: CollaborationCountField, delta: number): Promise<void>;
  listByOwner(ownerId: string, pagination: NormalizedPagination): Promise<CollaborationListResult>;
  /** Batch lookup by id, newest first — feeds "my collaborations" (owned + joined-as-member) via CollaborationMemberRepository.listCollaborationIdsByUser. */
  listByIds(ids: string[], pagination: NormalizedPagination): Promise<CollaborationListResult>;
  listPublic(
    filters: PublicCollaborationFilters,
    sort: CollaborationSort,
    pagination: NormalizedPagination,
  ): Promise<CollaborationListResult>;
  /** "Suggested Skills" discovery — most in-demand skills across public active projects. */
  getTopRequiredSkills(limit: number): Promise<Array<{ skill: string; count: number }>>;
}
