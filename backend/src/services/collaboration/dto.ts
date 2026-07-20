import type {
  CollaborationDocument,
  CollaborationStatus,
  CollaborationVisibility,
  IReferenceImage,
  ITimeline,
  ProjectType,
} from '@models/collaboration.model';
import type { CollaborationRole } from '@models/collaboration-member.model';

export interface CollaborationDto {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  moodBoardUrl: string | null;
  referenceImages: IReferenceImage[];
  requiredSkills: string[];
  category: string;
  projectType: ProjectType;
  timeline: ITimeline;
  expectedDeliverables: string[];
  visibility: CollaborationVisibility;
  maxTeamSize: number;
  membersCount: number;
  status: CollaborationStatus;
  myRole: CollaborationRole | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Shared by CollaborationService and CollaborationRecommendationService (popular-projects listing) so the mapping never drifts. */
export function toCollaborationDto(
  collaboration: CollaborationDocument,
  myRole: CollaborationRole | null = null,
): CollaborationDto {
  return {
    id: collaboration.id as string,
    ownerId: collaboration.ownerId.toString(),
    title: collaboration.title,
    description: collaboration.description,
    moodBoardUrl: collaboration.moodBoardUrl,
    referenceImages: collaboration.referenceImages,
    requiredSkills: collaboration.requiredSkills,
    category: collaboration.category,
    projectType: collaboration.projectType,
    timeline: collaboration.timeline,
    expectedDeliverables: collaboration.expectedDeliverables,
    visibility: collaboration.visibility,
    maxTeamSize: collaboration.maxTeamSize,
    membersCount: collaboration.membersCount,
    status: collaboration.status,
    myRole,
    createdAt: collaboration.createdAt,
    updatedAt: collaboration.updatedAt,
  };
}
