import type { DesignerSummary } from '@/types/talentmatch.types';

export type NotificationCategory =
  | 'auth'
  | 'feed'
  | 'portfolio'
  | 'jobs'
  | 'talentmatch'
  | 'recruiter'
  | 'peers'
  | 'messaging'
  | 'trendpulse'
  | 'mentor'
  | 'admin';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

/** The read-model the Notification Center renders — already grouped ("8 designers liked your portfolio"). */
export interface NotificationGroup {
  id: string;
  category: NotificationCategory;
  type: string;
  priority: NotificationPriority;
  count: number;
  sampleActors: DesignerSummary[];
  title: string;
  body: string;
  link: string | null;
  metadata: Record<string, unknown>;
  isRead: boolean;
  isArchived: boolean;
  lastEventAt: string;
  createdAt: string;
}

export interface NotificationPreferences {
  mutedCategories: NotificationCategory[];
  realtimeEnabled: boolean;
}

// --- Realtime payloads (server → client) ---
export interface UnreadCountPayload {
  unreadCount: number;
}
