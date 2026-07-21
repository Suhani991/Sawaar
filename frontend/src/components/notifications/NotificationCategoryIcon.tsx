import type { NotificationCategory } from '@/types/notification.types';

const ICON_BY_CATEGORY: Record<NotificationCategory, string> = {
  auth: '🔐',
  feed: '❤️',
  portfolio: '🖼️',
  jobs: '💼',
  talentmatch: '🎯',
  recruiter: '📋',
  peers: '🤝',
  messaging: '💬',
  trendpulse: '📈',
  mentor: '🧭',
  admin: '📣',
};

interface NotificationCategoryIconProps {
  category: NotificationCategory;
}

export function NotificationCategoryIcon({ category }: NotificationCategoryIconProps) {
  return (
    <span
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-obsidian-700 text-base"
      aria-hidden="true"
    >
      {ICON_BY_CATEGORY[category]}
    </span>
  );
}
