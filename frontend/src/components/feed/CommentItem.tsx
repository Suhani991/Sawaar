import { useState } from 'react';
import { useAuthorProfile } from '@hooks/useAuthorProfile';
import { useAuth } from '@hooks/useAuth';
import { EngagementButton } from '@components/feed/EngagementButton';
import { interactionApi } from '@/api/interaction.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { Comment } from '@/types/feed.types';

interface CommentItemProps {
  comment: Comment;
  onDeleted: (commentId: string) => void;
  isReply?: boolean;
}

export function CommentItem({ comment, onDeleted, isReply = false }: CommentItemProps) {
  const { user } = useAuth();
  const { profile } = useAuthorProfile(comment.authorId);
  const [error, setError] = useState<string | null>(null);
  const isOwnComment = user?.id === comment.authorId;

  async function handleDelete(): Promise<void> {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await interactionApi.deleteComment(comment.id);
      onDeleted(comment.id);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the comment.'));
    }
  }

  return (
    <div className={isReply ? 'ml-8 border-l border-obsidian-600/60 pl-3' : ''}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-sm font-medium text-ivory-50">{profile?.displayName ?? 'A designer'}</span>
          <span className="ml-2 text-xs text-ivory-500">{new Date(comment.createdAt).toLocaleDateString()}</span>
          {comment.isEdited && <span className="ml-2 text-xs text-ivory-600">(edited)</span>}
          <p className="mt-0.5 text-sm text-ivory-200">{comment.text}</p>
        </div>
        {isOwnComment && (
          <button type="button" onClick={handleDelete} className="text-xs text-ivory-600 hover:text-red-400">
            Delete
          </button>
        )}
      </div>
      <div className="mt-1">
        <EngagementButton
          active={false}
          count={comment.likesCount}
          activeGlyph="♥"
          inactiveGlyph="♡"
          label="Like comment"
          onToggle={async () => (await interactionApi.toggleLike('comment', comment.id)).liked}
        />
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
