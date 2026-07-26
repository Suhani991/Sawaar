import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { Button } from '@components/ui/Button';
import { TextArea } from '@components/ui/TextArea';
import { CommentItem } from '@components/feed/CommentItem';
import { EmptyState, Skeleton } from '@design-system/components';
import { interactionApi } from '@/api/interaction.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { Comment, CommentTargetType } from '@/types/feed.types';

interface CommentSectionProps {
  targetType: CommentTargetType;
  targetId: string;
}

interface ThreadState {
  comment: Comment;
  replies: Comment[];
  repliesOpen: boolean;
}

export function CommentSection({ targetType, targetId }: CommentSectionProps) {
  const [threads, setThreads] = useState<ThreadState[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [replyDraftFor, setReplyDraftFor] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isPosting, setIsPosting] = useState(false);

  useEffect(() => {
    interactionApi
      .listComments(targetType, targetId)
      .then((result) => {
        setThreads(result.items.map((comment) => ({ comment, replies: [], repliesOpen: false })));
        setNextCursor(result.nextCursor);
        setHasMore(result.hasMore);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load comments.')))
      .finally(() => setIsLoading(false));
  }, [targetType, targetId]);

  async function loadMore(): Promise<void> {
    const result = await interactionApi.listComments(targetType, targetId, { cursor: nextCursor ?? undefined });
    setThreads((current) => [
      ...current,
      ...result.items.map((comment) => ({ comment, replies: [], repliesOpen: false })),
    ]);
    setNextCursor(result.nextCursor);
    setHasMore(result.hasMore);
  }

  async function handlePostComment(): Promise<void> {
    if (!draft.trim()) return;
    setIsPosting(true);
    try {
      const comment = await interactionApi.createComment(targetType, targetId, draft);
      setThreads((current) => [{ comment, replies: [], repliesOpen: false }, ...current]);
      setDraft('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not post the comment.'));
    } finally {
      setIsPosting(false);
    }
  }

  async function handlePostReply(parentCommentId: string): Promise<void> {
    if (!replyText.trim()) return;
    setIsPosting(true);
    try {
      const reply = await interactionApi.createComment(targetType, targetId, replyText, parentCommentId);
      setThreads((current) =>
        current.map((thread) =>
          thread.comment.id === parentCommentId
            ? { ...thread, replies: [...thread.replies, reply], repliesOpen: true }
            : thread,
        ),
      );
      setReplyText('');
      setReplyDraftFor(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not post the reply.'));
    } finally {
      setIsPosting(false);
    }
  }

  async function toggleReplies(thread: ThreadState): Promise<void> {
    if (thread.repliesOpen) {
      setThreads((current) =>
        current.map((t) => (t.comment.id === thread.comment.id ? { ...t, repliesOpen: false } : t)),
      );
      return;
    }
    const result = await interactionApi.listReplies(thread.comment.id);
    setThreads((current) =>
      current.map((t) =>
        t.comment.id === thread.comment.id ? { ...t, replies: result.items, repliesOpen: true } : t,
      ),
    );
  }

  function handleThreadDeleted(commentId: string): void {
    setThreads((current) => current.filter((thread) => thread.comment.id !== commentId));
  }

  function handleReplyDeleted(parentCommentId: string, replyId: string): void {
    setThreads((current) =>
      current.map((thread) =>
        thread.comment.id === parentCommentId
          ? { ...thread, replies: thread.replies.filter((reply) => reply.id !== replyId) }
          : thread,
      ),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2">
        <TextArea
          aria-label="Add a comment"
          placeholder="Share your thoughts…"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          className="min-h-[3rem] flex-1"
        />
        <Button onClick={handlePostComment} isLoading={isPosting} className="self-end">
          Post
        </Button>
      </div>

      {error && <p className="text-sm text-terracotta">{error}</p>}

      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-3/4 rounded-xl" />
        </div>
      ) : threads.length === 0 ? (
        <EmptyState icon={MessageCircle} title="No comments yet" description="Be the first to share your thoughts." />
      ) : (
        <ul className="flex flex-col gap-4">
          {threads.map((thread) => (
            <li key={thread.comment.id} className="flex flex-col gap-2">
              <CommentItem comment={thread.comment} onDeleted={handleThreadDeleted} />
              <div className="ml-1 flex items-center gap-3 text-xs">
                {thread.comment.repliesCount > 0 && (
                  <button
                    type="button"
                    onClick={() => toggleReplies(thread)}
                    className="text-stone hover:text-clay"
                  >
                    {thread.repliesOpen ? 'Hide replies' : `View ${thread.comment.repliesCount} replies`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setReplyDraftFor(replyDraftFor === thread.comment.id ? null : thread.comment.id)}
                  className="text-stone hover:text-clay"
                >
                  Reply
                </button>
              </div>

              {replyDraftFor === thread.comment.id && (
                <div className="ml-8 flex gap-2">
                  <TextArea
                    aria-label="Reply"
                    placeholder="Write a reply…"
                    value={replyText}
                    onChange={(event) => setReplyText(event.target.value)}
                    className="min-h-[2.5rem] flex-1"
                  />
                  <Button
                    onClick={() => handlePostReply(thread.comment.id)}
                    isLoading={isPosting}
                    variant="secondary"
                    className="self-end"
                  >
                    Reply
                  </Button>
                </div>
              )}

              {thread.repliesOpen && thread.replies.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {thread.replies.map((reply) => (
                    <li key={reply.id}>
                      <CommentItem
                        comment={reply}
                        isReply
                        onDeleted={(replyId) => handleReplyDeleted(thread.comment.id, replyId)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {hasMore && (
        <Button variant="ghost" onClick={loadMore}>
          Load more comments
        </Button>
      )}
    </div>
  );
}
