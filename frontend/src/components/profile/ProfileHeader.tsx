import type { ReactNode } from 'react';
import { Globe } from 'lucide-react';
import { Badge, Icon } from '@design-system/components';
import { AVAILABILITY_LABEL, AVAILABILITY_TONE } from '@components/profile/availability';
import type { OwnerProfile, PublicProfile, SocialLinks } from '@/types/profile.types';

interface ProfileHeaderProps {
  profile: OwnerProfile | PublicProfile;
  /** Sum of `likesCount` across the profile's own portfolio projects — not a `Profile` field itself, so the caller computes and passes it. */
  appreciationsCount?: number;
  actions?: ReactNode;
}

function StatBlock({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center">
      <span className="font-display text-lg font-semibold text-clay">{value}</span>
      <span className="text-xs uppercase tracking-wide text-stone">{label}</span>
    </div>
  );
}

/** The top-of-profile banner: cover image, avatar, name/headline, and follow/portfolio stats. */
export function ProfileHeader({ profile, appreciationsCount, actions }: ProfileHeaderProps) {
  return (
    <div className="overflow-hidden rounded-2xl">
      <div
        className="h-40 w-full bg-sand bg-cover bg-center sm:h-56"
        style={profile.coverUrl ? { backgroundImage: `url(${profile.coverUrl})` } : undefined}
      />
      <div className="surface -mt-12 flex flex-col gap-4 rounded-2xl p-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-end gap-4">
          <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-ivory bg-beige">
            {profile.photoUrl && (
              <img
                src={profile.photoUrl}
                alt={profile.displayName}
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold text-charcoal">
                {profile.displayName}
              </h1>
              {profile.availability && (
                <Badge tone={AVAILABILITY_TONE[profile.availability]}>
                  {AVAILABILITY_LABEL[profile.availability]}
                </Badge>
              )}
            </div>
            <p className="text-sm text-stone">@{profile.username}</p>
            {profile.headline && <p className="mt-1 text-sm text-clay">{profile.headline}</p>}
            {profile.location && (profile.location.city || profile.location.country) && (
              <p className="mt-1 text-xs text-stone">
                {[profile.location.city, profile.location.country].filter(Boolean).join(', ')}
              </p>
            )}
            {Object.entries(profile.socialLinks).some(([, url]) => url) && (
              <div className="mt-2 flex items-center gap-3">
                {(Object.entries(profile.socialLinks) as Array<[keyof SocialLinks, string | undefined]>)
                  .filter(([, url]) => url)
                  .map(([platform, url]) => (
                    <a
                      key={platform}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={platform}
                      className="text-stone transition-colors duration-150 hover:text-clay"
                    >
                      <Icon icon={Globe} size="sm" />
                    </a>
                  ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <StatBlock label="Projects" value={profile.portfolioProjectsCount} />
          <StatBlock label="Followers" value={profile.followersCount} />
          <StatBlock label="Following" value={profile.followingCount} />
          {typeof appreciationsCount === 'number' && (
            <StatBlock label="Appreciations" value={appreciationsCount} />
          )}
          <StatBlock label="Views" value={profile.viewsCount} />
          {actions}
        </div>
      </div>
    </div>
  );
}
