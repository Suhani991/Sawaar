import type { CollaborationRole } from '@/types/collaboration.types';
import type { DesignerSummary } from '@/types/talentmatch.types';

export type InvitationStatus = 'pending' | 'accepted' | 'rejected' | 'withdrawn';

export interface Invitation {
  id: string;
  collaborationId: string;
  collaborationTitle: string;
  inviterId: string;
  invitee: DesignerSummary;
  role: CollaborationRole;
  customRoleLabel: string | null;
  message: string | null;
  status: InvitationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SendInvitationPayload {
  inviteeId: string;
  role: CollaborationRole;
  customRoleLabel?: string;
  message?: string;
}
