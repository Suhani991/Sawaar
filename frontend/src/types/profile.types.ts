export type ProfileType = 'designer' | 'recruiter' | 'brand';
export type ProfileAvailability = 'available' | 'busy' | 'not_available';

export interface ExperienceEntry {
  title: string;
  company: string;
  from: string;
  to?: string;
  description?: string;
}

export interface EducationEntry {
  institute: string;
  degree: string;
  from: string;
  to?: string;
}

export interface SocialLinks {
  website?: string;
  instagram?: string;
  linkedin?: string;
  behance?: string;
}

export interface CompanyInfo {
  name?: string;
  industry?: string;
  website?: string;
  description?: string;
  logoUrl?: string;
  logoPublicId?: string;
}

export interface OwnerProfile {
  userId: string;
  username: string;
  name: string;
  email: string;
  role: string;
  profileType: ProfileType;
  displayName: string;
  headline: string | null;
  bio: string | null;
  phone: string | null;
  photoUrl: string | null;
  coverUrl: string | null;
  skills: string[];
  softwareSkills: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  socialLinks: SocialLinks;
  location: { city?: string; country?: string } | null;
  company: CompanyInfo | null;
  availability: ProfileAvailability | null;
  followersCount: number;
  followingCount: number;
  portfolioProjectsCount: number;
  viewsCount: number;
  createdAt: string;
}

/** Excludes phone/email — what `/profiles/:userId` and `/profiles/username/:username` return. */
export type PublicProfile = Omit<OwnerProfile, 'phone' | 'email'>;

export interface UpdateProfilePayload {
  profileType?: ProfileType;
  displayName?: string;
  headline?: string;
  bio?: string;
  phone?: string;
  location?: { city?: string; country?: string };
  skills?: string[];
  softwareSkills?: string[];
  experience?: ExperienceEntry[];
  education?: EducationEntry[];
  socialLinks?: SocialLinks;
  company?: CompanyInfo;
}

export interface ProfileSearchQuery {
  q?: string;
  profileType?: ProfileType;
  skills?: string;
  city?: string;
  country?: string;
  page?: number;
  limit?: number;
}
