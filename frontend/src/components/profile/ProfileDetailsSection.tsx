import { Card } from '@components/ui/Card';
import { SkillBadge } from '@components/profile/SkillBadge';
import { ExperienceCard } from '@components/profile/ExperienceCard';
import { EducationCard } from '@components/profile/EducationCard';
import type { OwnerProfile, PublicProfile } from '@/types/profile.types';

interface ProfileDetailsSectionProps {
  profile: OwnerProfile | PublicProfile;
}

/**
 * Shared body content for both "my profile" and "public profile" pages —
 * bio, skills, experience, education, links, company info. Neither page
 * needs its own copy of this rendering; they differ only in header actions
 * and where the data comes from.
 */
export function ProfileDetailsSection({ profile }: ProfileDetailsSectionProps) {
  const socialEntries = Object.entries(profile.socialLinks).filter(([, url]) => Boolean(url));

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="flex flex-col gap-6 lg:col-span-2">
        {profile.bio && (
          <Card>
            <h2 className="font-display text-lg text-gold-400">About</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-ivory-200">{profile.bio}</p>
          </Card>
        )}

        {profile.experience.length > 0 && (
          <Card>
            <h2 className="font-display text-lg text-gold-400">Experience</h2>
            <div className="mt-4 flex flex-col gap-4">
              {profile.experience.map((entry, index) => (
                <ExperienceCard key={`${entry.title}-${index}`} entry={entry} />
              ))}
            </div>
          </Card>
        )}

        {profile.education.length > 0 && (
          <Card>
            <h2 className="font-display text-lg text-gold-400">Education</h2>
            <div className="mt-4 flex flex-col gap-4">
              {profile.education.map((entry, index) => (
                <EducationCard key={`${entry.institute}-${index}`} entry={entry} />
              ))}
            </div>
          </Card>
        )}
      </div>

      <div className="flex flex-col gap-6">
        {profile.skills.length > 0 && (
          <Card>
            <h2 className="font-display text-lg text-gold-400">Skills</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <SkillBadge key={skill} skill={skill} />
              ))}
            </div>
          </Card>
        )}

        {profile.softwareSkills.length > 0 && (
          <Card>
            <h2 className="font-display text-lg text-gold-400">Software</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.softwareSkills.map((skill) => (
                <SkillBadge key={skill} skill={skill} />
              ))}
            </div>
          </Card>
        )}

        {profile.company && (profile.company.name || profile.company.description) && (
          <Card>
            <h2 className="font-display text-lg text-gold-400">Company</h2>
            <div className="mt-3 flex items-center gap-3">
              {profile.company.logoUrl && (
                <img
                  src={profile.company.logoUrl}
                  alt={profile.company.name}
                  className="h-10 w-10 rounded-lg object-cover"
                />
              )}
              <div>
                <p className="font-medium text-ivory-50">{profile.company.name}</p>
                <p className="text-xs text-ivory-500">{profile.company.industry}</p>
              </div>
            </div>
            {profile.company.description && (
              <p className="mt-3 text-sm text-ivory-300">{profile.company.description}</p>
            )}
          </Card>
        )}

        {socialEntries.length > 0 && (
          <Card>
            <h2 className="font-display text-lg text-gold-400">Links</h2>
            <div className="mt-3 flex flex-col gap-2">
              {socialEntries.map(([platform, url]) => (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm capitalize text-ivory-300 hover:text-gold-400"
                >
                  {platform}
                </a>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
