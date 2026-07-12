import { Badge } from '@components/ui/Badge';

interface SkillBadgeProps {
  skill: string;
}

export function SkillBadge({ skill }: SkillBadgeProps) {
  return <Badge tone="gold">{skill}</Badge>;
}
