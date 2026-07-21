import { cn } from '@utils/cn';
import type { NotificationPriority } from '@/types/notification.types';

const COLOR_BY_PRIORITY: Record<NotificationPriority, string> = {
  low: 'bg-ivory-600/60',
  normal: 'bg-sky-400',
  high: 'bg-gold-400',
  urgent: 'bg-red-400',
};

interface PriorityDotProps {
  priority: NotificationPriority;
}

export function PriorityDot({ priority }: PriorityDotProps) {
  if (priority === 'low' || priority === 'normal') {
    return null;
  }
  return (
    <span
      className={cn('inline-block h-1.5 w-1.5 rounded-full', COLOR_BY_PRIORITY[priority])}
      title={priority === 'urgent' ? 'Urgent' : 'Important'}
    />
  );
}
