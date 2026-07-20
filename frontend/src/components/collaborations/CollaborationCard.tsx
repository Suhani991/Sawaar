import { Link } from 'react-router-dom';
import { Badge } from '@components/ui/Badge';
import { Card } from '@components/ui/Card';
import { ROUTES } from '@constants/routes.constants';
import type { Collaboration } from '@/types/collaboration.types';

interface CollaborationCardProps {
  collaboration: Collaboration;
}

export function CollaborationCard({ collaboration }: CollaborationCardProps) {
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link
            to={ROUTES.COLLABORATION_DETAIL(collaboration.id)}
            className="font-display text-lg text-ivory-50 hover:text-gold-300"
          >
            {collaboration.title}
          </Link>
          <p className="text-xs text-ivory-500">{collaboration.category}</p>
        </div>
        <Badge tone="gold" className="capitalize">
          {collaboration.projectType}
        </Badge>
      </div>

      <p className="line-clamp-2 text-sm text-ivory-300">{collaboration.description}</p>

      {collaboration.requiredSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {collaboration.requiredSkills.slice(0, 6).map((skill) => (
            <Badge key={skill}>{skill}</Badge>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between border-t border-obsidian-600/60 pt-3 text-xs text-ivory-500">
        <span>
          {collaboration.membersCount}/{collaboration.maxTeamSize} members
        </span>
        {collaboration.visibility === 'private' && <Badge tone="neutral">Private</Badge>}
      </div>
    </Card>
  );
}
