import type { DesignerSummary } from '@/types/talentmatch.types';

export type { DesignerSummary };

export type ApplicationStatus =
  | 'applied'
  | 'under_review'
  | 'shortlisted'
  | 'interview_scheduled'
  | 'offer_extended'
  | 'accepted'
  | 'rejected';

export type InterviewStatus = 'not_scheduled' | 'scheduled' | 'completed' | 'cancelled';

export interface ApplicationMatchScore {
  score: number;
  explanation: string;
  missingSkills: string[];
  portfolioStrength: number;
  computedAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  designerId: string;
  designer: DesignerSummary | null;
  coverNote: string | null;
  resumeUrl: string | null;
  attachedPortfolioProjectId: string | null;
  matchScore: ApplicationMatchScore | null;
  status: ApplicationStatus;
  interviewStatus: InterviewStatus;
  interviewAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateApplicationPayload {
  coverNote?: string;
  attachedPortfolioProjectId?: string;
}

export interface UpdateApplicationStatusPayload {
  status?: ApplicationStatus;
  interviewStatus?: InterviewStatus;
  interviewAt?: string | null;
  notes?: string;
}

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  applied: 'Applied',
  under_review: 'Under Review',
  shortlisted: 'Shortlisted',
  interview_scheduled: 'Interview Scheduled',
  offer_extended: 'Offer Extended',
  accepted: 'Accepted',
  rejected: 'Rejected',
};

export const APPLICATION_PIPELINE_STAGES: ApplicationStatus[] = [
  'applied',
  'under_review',
  'shortlisted',
  'interview_scheduled',
  'offer_extended',
  'accepted',
  'rejected',
];
