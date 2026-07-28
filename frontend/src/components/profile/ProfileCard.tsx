import { Link } from 'react-router-dom';
import { Card } from '@components/ui/Card';
import { SkillBadge } from '@components/profile/SkillBadge';
import { Badge } from '@design-system/components';
import { AVAILABILITY_LABEL, AVAILABILITY_TONE } from '@components/profile/availability';
import { ROUTES } from '@constants/routes.constants';
import type { PublicProfile } from '@/types/profile.types';

interface ProfileCardProps {
  profile: PublicProfile;
}

/** The "Designer Card" — a compact editorial summary used in Discovery and search grids. */
export function ProfileCard({ profile }: ProfileCardProps) {
  return (
    <Link to={ROUTES.PROFILE_BY_USERNAME(profile.username)}>
      <Card className="hover-lift flex h-full flex-col gap-3">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-sand">
            {profile.photoUrl && (
              <img
                src={profile.photoUrl}
                alt={profile.displayName}
                className="h-full w-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-lg text-charcoal">{profile.displayName}</p>
            <p className="truncate text-xs text-stone">@{profile.username}</p>
          </div>
        </div>

        {profile.headline && <p className="text-sm text-clay">{profile.headline}</p>}

        {profile.availability && (
          <Badge tone={AVAILABILITY_TONE[profile.availability]} className="self-start">
            {AVAILABILITY_LABEL[profile.availability]}
          </Badge>
        )}

        {profile.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {profile.skills.slice(0, 4).map((skill, i) => (
              <SkillBadge key={`${skill}-${i}`} skill={skill} />
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}
