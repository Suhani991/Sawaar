export type CollaborationStatus = 'active' | 'completed' | 'archived';
export type CollaborationVisibility = 'public' | 'private';
export type ProjectType = 'personal' | 'commercial' | 'competition' | 'student' | 'other';

export type CollaborationRole =
  | 'owner'
  | 'co_owner'
  | 'designer'
  | 'illustrator'
  | 'pattern_maker'
  | 'textile_specialist'
  | 'photographer'
  | 'stylist'
  | 'other';

export const COLLABORATION_ROLE_LABELS: Record<CollaborationRole, string> = {
  owner: 'Owner',
  co_owner: 'Co-Owner',
  designer: 'Designer',
  illustrator: 'Illustrator',
  pattern_maker: 'Pattern Maker',
  textile_specialist: 'Textile Specialist',
  photographer: 'Photographer',
  stylist: 'Stylist',
  other: 'Other',
};

export const INVITABLE_ROLES: CollaborationRole[] = [
  'co_owner',
  'designer',
  'illustrator',
  'pattern_maker',
  'textile_specialist',
  'photographer',
  'stylist',
  'other',
];

export interface CollaborationMember {
  id: string;
  designer: {
    userId: string;
    username: string;
    displayName: string;
    headline: string | null;
    photoUrl: string | null;
  };
  role: CollaborationRole;
  customRoleLabel: string | null;
  joinedAt: string;
}

export interface ReferenceImage {
  url: string;
  publicId: string;
}

export interface Timeline {
  startDate: string | null;
  endDate: string | null;
}

export interface Collaboration {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  moodBoardUrl: string | null;
  referenceImages: ReferenceImage[];
  requiredSkills: string[];
  category: string;
  projectType: ProjectType;
  timeline: Timeline;
  expectedDeliverables: string[];
  visibility: CollaborationVisibility;
  maxTeamSize: number;
  membersCount: number;
  status: CollaborationStatus;
  myRole: CollaborationRole | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCollaborationPayload {
  title: string;
  description: string;
  requiredSkills?: string[];
  category: string;
  projectType?: ProjectType;
  timeline?: Partial<Timeline>;
  expectedDeliverables?: string[];
  visibility?: CollaborationVisibility;
  maxTeamSize?: number;
}

export type UpdateCollaborationPayload = Partial<CreateCollaborationPayload>;

export interface ListPublicCollaborationsQuery {
  q?: string;
  skill?: string;
  category?: string;
  projectType?: ProjectType;
  sort?: 'newest' | 'popular';
  page?: number;
  limit?: number;
}
