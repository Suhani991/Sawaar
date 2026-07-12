import { Link } from 'react-router-dom';
import { Card } from '@components/ui/Card';
import { SkillBadge } from '@components/profile/SkillBadge';
import { ROUTES } from '@constants/routes.constants';
import type { PublicProfile } from '@/types/profile.types';

interface ProfileCardProps {
  profile: PublicProfile;
}

/** Compact profile summary used in search results and grids. */
export function ProfileCard({ profile }: ProfileCardProps) {
  return (
    <Link to={ROUTES.PROFILE_BY_USERNAME(profile.username)}>
      <Card className="flex h-full flex-col gap-3 transition-colors hover:border-gold-400/40">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full bg-obsidian-600">
            {profile.photoUrl && (
              <img
                src={profile.photoUrl}
                alt={profile.displayName}
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-medium text-ivory-50">{profile.displayName}</p>
            <p className="truncate text-xs text-ivory-500">@{profile.username}</p>
          </div>
        </div>

        {profile.headline && <p className="text-sm text-gold-300">{profile.headline}</p>}

        {profile.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {profile.skills.slice(0, 4).map((skill) => (
              <SkillBadge key={skill} skill={skill} />
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}
