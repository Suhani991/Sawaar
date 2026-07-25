import type { ReactNode } from 'react';
import type { OwnerProfile, PublicProfile } from '@/types/profile.types';

interface ProfileHeaderProps {
  profile: OwnerProfile | PublicProfile;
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
export function ProfileHeader({ profile, actions }: ProfileHeaderProps) {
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
            <h1 className="font-display text-2xl font-semibold text-charcoal">
              {profile.displayName}
            </h1>
            <p className="text-sm text-stone">@{profile.username}</p>
            {profile.headline && <p className="mt-1 text-sm text-clay">{profile.headline}</p>}
            {profile.location && (profile.location.city || profile.location.country) && (
              <p className="mt-1 text-xs text-stone">
                {[profile.location.city, profile.location.country].filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6">
          <StatBlock label="Portfolio" value={profile.portfolioProjectsCount} />
          <StatBlock label="Followers" value={profile.followersCount} />
          <StatBlock label="Following" value={profile.followingCount} />
          {actions}
        </div>
      </div>
    </div>
  );
}
