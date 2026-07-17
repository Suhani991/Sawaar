import { Badge } from '@components/ui/Badge';
import { POST_TYPE_LABELS, type PostType } from '@/types/feed.types';

export function PostTypeBadge({ postType }: { postType: PostType }) {
  return (
    <Badge tone="gold" className="uppercase tracking-wide">
      {POST_TYPE_LABELS[postType]}
    </Badge>
  );
}
