import type { ProfileAvailability } from '@/types/profile.types';

/** Shared by ProfileHeader and ProfileCard so the label/tone mapping is never duplicated. */
export const AVAILABILITY_LABEL: Record<ProfileAvailability, string> = {
  available: 'Available for work',
  busy: 'Currently busy',
  not_available: 'Not available',
};

export const AVAILABILITY_TONE: Record<ProfileAvailability, 'success' | 'neutral' | 'danger'> = {
  available: 'success',
  busy: 'neutral',
  not_available: 'danger',
};
