import type { LucideIcon } from 'lucide-react';
import { BarChart3, Briefcase, Compass, FolderKanban, Sparkles, Upload, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Icon } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import type { UserRole } from '@/types/auth.types';

interface QuickAction {
  label: string;
  href: string;
  icon: LucideIcon;
}

const DESIGNER_ACTIONS: QuickAction[] = [
  { label: 'Upload Project', href: ROUTES.PORTFOLIO_NEW, icon: Upload },
  { label: 'Browse Jobs', href: ROUTES.JOB_BOARD, icon: Briefcase },
  { label: 'Find Collaborators', href: ROUTES.COLLABORATIONS_BROWSE, icon: Users },
  { label: 'AI Tools', href: ROUTES.MENTOR, icon: Sparkles },
];

const RECRUITER_ACTIONS: QuickAction[] = [
  { label: 'Post a Job', href: ROUTES.JOBS_NEW, icon: Briefcase },
  { label: 'My Jobs', href: ROUTES.JOBS_MY, icon: FolderKanban },
  { label: 'Find Talent', href: ROUTES.DISCOVER, icon: Compass },
  { label: 'Analytics', href: ROUTES.ANALYTICS, icon: BarChart3 },
];

interface QuickActionsSectionProps {
  role: UserRole;
}

/** Four role-aware shortcut tiles — pure navigation, no business logic of its own. */
export function QuickActionsSection({ role }: QuickActionsSectionProps) {
  const actions = role === 'recruiter' ? RECRUITER_ACTIONS : DESIGNER_ACTIONS;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {actions.map((action) => (
        <Link
          key={action.href}
          to={action.href}
          className="surface hover-lift flex flex-col items-center gap-2 rounded-2xl px-4 py-6 text-center"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-400/15 text-clay">
            <Icon icon={action.icon} size="md" />
          </span>
          <span className="text-sm font-medium text-charcoal">{action.label}</span>
        </Link>
      ))}
    </div>
  );
}
