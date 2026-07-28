import { useState } from 'react';
import { Heart } from 'lucide-react';
import { useAuthorProfile } from '@hooks/useAuthorProfile';
import { useAuth } from '@hooks/useAuth';
import { EngagementButton } from '@components/feed/EngagementButton';
import { Dialog } from '@design-system/components';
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
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const isOwnComment = user?.id === comment.authorId;

  async function handleDelete(): Promise<void> {
    setIsDeleting(true);
    try {
      await interactionApi.deleteComment(comment.id);
      onDeleted(comment.id);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not delete the comment.'));
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  return (
    <div className={isReply ? 'ml-8 border-l border-beige/60 pl-3' : ''}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-sm font-medium text-charcoal">{profile?.displayName ?? 'A designer'}</span>
          <span className="ml-2 text-xs text-stone">{new Date(comment.createdAt).toLocaleDateString()}</span>
          {comment.isEdited && <span className="ml-2 text-xs text-stone">(edited)</span>}
          <p className="mt-0.5 text-sm text-charcoal">{comment.text}</p>
        </div>
        {isOwnComment && (
          <button type="button" onClick={() => setShowDeleteConfirm(true)} className="text-xs text-stone hover:text-terracotta">
            Delete
          </button>
        )}
      </div>
      <div className="mt-1">
        <EngagementButton
          active={false}
          count={comment.likesCount}
          icon={Heart}
          label="Like comment"
          onToggle={async () => (await interactionApi.toggleLike('comment', comment.id)).liked}
        />
      </div>
      {error && <p className="text-xs text-terracotta">{error}</p>}

      <Dialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title="Delete this comment?"
        confirmLabel="Delete"
        tone="danger"
        isConfirming={isDeleting}
      />
    </div>
  );
}
