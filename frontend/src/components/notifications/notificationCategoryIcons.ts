import {
  Briefcase,
  ClipboardList,
  Compass,
  Heart,
  Image,
  Megaphone,
  MessageCircle,
  ShieldCheck,
  Target,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { NotificationCategory } from '@/types/notification.types';

export const CATEGORY_ICON: Record<NotificationCategory, LucideIcon> = {
  auth: ShieldCheck,
  feed: Heart,
  portfolio: Image,
  jobs: Briefcase,
  talentmatch: Target,
  recruiter: ClipboardList,
  peers: Users,
  messaging: MessageCircle,
  trendpulse: TrendingUp,
  mentor: Compass,
  admin: Megaphone,
};
