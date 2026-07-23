import type {
  CollaborationDocument,
  CollaborationStatus,
  CollaborationVisibility,
  IReferenceImage,
  ITimeline,
  ProjectType,
} from '@models/collaboration.model';
import type { ModerationStatus } from '@models/moderation-status';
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
  /** Sprint 14 (Smart Search) — only collaborations with at least one unfilled team slot. */
  hasOpenPositions?: boolean;
  /** Sprint 14 (Smart Search) — only collaborations whose timeline starts on/after this date. */
  startingAfter?: Date;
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
  /**
   * Sprint 14 (Smart Search) — "Recommended Collaborations" discovery: public/active
   * projects ranked by how many of `skills` they require, excluding ones the
   * viewer already owns. Mirrors ProfileRepository.findCandidatesBySkills's
   * exact prefilter-by-overlap shape, just on the other side of the match.
   */
  recommendForSkills(skills: string[], excludeOwnerId: string, limit: number): Promise<CollaborationDocument[]>;
  /** Sprint 16 (Admin Panel) — ModerationService's hide/remove/restore action. */
  setModerationStatus(id: string, status: ModerationStatus): Promise<void>;
  /** Sprint 16 (Admin Panel) — dashboard KPI: total collaborations platform-wide. */
  countAll(): Promise<number>;
}
