import { Icon } from '@design-system/components';
import { CATEGORY_ICON } from '@components/notifications/notificationCategoryIcons';
import type { NotificationCategory } from '@/types/notification.types';

interface NotificationCategoryIconProps {
  category: NotificationCategory;
  className?: string;
}

export function NotificationCategoryIcon({ category, className }: NotificationCategoryIconProps) {
  return (
    <span
      className={className ?? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand text-clay'}
      aria-hidden="true"
    >
      <Icon icon={CATEGORY_ICON[category]} size="sm" />
    </span>
  );
}
