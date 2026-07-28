import { useState } from 'react';
import { Check, CheckCheck, Forward, Pencil, Reply as ReplyIcon, Smile, Trash2 } from 'lucide-react';
import { cn } from '@utils/cn';
import { AttachmentPreview } from '@components/messaging/AttachmentPreview';
import { SharePreviewCard } from '@components/messaging/SharePreviewCard';
import { ReactionBar } from '@components/messaging/ReactionBar';
import { EmojiPicker } from '@components/messaging/EmojiPicker';
import { Icon } from '@design-system/components';
import type { Message } from '@/types/messaging.types';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  isGroup: boolean;
  seen: boolean;
  onReact: (messageId: string, emoji: string) => void;
  onReply: (message: Message) => void;
  onForward: (message: Message) => void;
  onEdit: (messageId: string, text: string) => void;
  onDelete: (messageId: string) => void;
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function MessageBubble({
  message,
  isMine,
  isGroup,
  seen,
  onReact,
  onReply,
  onForward,
  onEdit,
  onDelete,
}: MessageBubbleProps) {
  const [showEmoji, setShowEmoji] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.text ?? '');

  function saveEdit(): void {
    const trimmed = editText.trim();
    if (trimmed && trimmed !== message.text) {
      onEdit(message.id, trimmed);
    }
    setIsEditing(false);
  }

  return (
    <div className={cn('group flex flex-col', isMine ? 'items-end' : 'items-start')}>
      {isGroup && !isMine && !message.isDeleted && (
        <span className="mb-0.5 px-1 text-[11px] text-stone">{message.sender.displayName}</span>
      )}

      <div className={cn('flex items-end gap-2', isMine ? 'flex-row-reverse' : 'flex-row')}>
        <div
          className={cn(
            'max-w-md rounded-2xl px-3 py-2 text-sm',
            isMine ? 'bg-rose-400/20 text-charcoal' : 'bg-sand text-charcoal',
            message.isDeleted && 'italic text-stone',
          )}
        >
          {message.isForwarded && !message.isDeleted && (
            <p className="mb-1 text-[10px] uppercase tracking-wide text-stone">Forwarded</p>
          )}

          {message.replyTo && !message.isDeleted && (
            <div className="mb-1 border-l-2 border-clay/50 pl-2 text-xs text-stone">
              {message.replyTo.text ?? 'Attachment'}
            </div>
          )}

          {message.isDeleted ? (
            <span>This message was deleted</span>
          ) : isEditing ? (
            <div className="flex flex-col gap-1">
              <textarea
                value={editText}
                onChange={(event) => setEditText(event.target.value)}
                className="min-h-[3rem] w-64 rounded-md bg-linen p-2 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-clay"
              />
              <div className="flex gap-2 text-xs">
                <button type="button" onClick={saveEdit} className="text-clay hover:underline">
                  Save
                </button>
                <button type="button" onClick={() => setIsEditing(false)} className="text-stone hover:underline">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              {message.attachments.length > 0 && (
                <div className="mb-1 flex flex-col gap-1">
                  {message.attachments.map((attachment) => (
                    <AttachmentPreview key={attachment.id} attachment={attachment} />
                  ))}
                </div>
              )}
              {message.sharePreview && <SharePreviewCard share={message.sharePreview} />}
              {message.text && <p className="whitespace-pre-wrap break-words">{message.text}</p>}
            </>
          )}

          <div className={cn('mt-0.5 flex items-center gap-1 text-[10px] text-stone', isMine && 'justify-end')}>
            <span>{formatTime(message.createdAt)}</span>
            {message.isEdited && !message.isDeleted && <span>· edited</span>}
            {isMine && !message.isDeleted && (
              <Icon icon={seen ? CheckCheck : Check} size="xs" className={cn(seen && 'text-clay')} aria-label={seen ? 'Seen' : 'Sent'} />
            )}
          </div>

          <ReactionBar reactions={message.reactions} onToggle={(emoji) => onReact(message.id, emoji)} />
        </div>

        {!message.isDeleted && (
          <div className="relative flex items-center gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100">
            <button
              type="button"
              onClick={() => setShowEmoji((value) => !value)}
              className="text-stone transition-colors duration-150 hover:text-clay"
              aria-label="React"
            >
              <Icon icon={Smile} size="xs" />
            </button>
            <button
              type="button"
              onClick={() => onReply(message)}
              className="text-stone transition-colors duration-150 hover:text-clay"
              aria-label="Reply"
            >
              <Icon icon={ReplyIcon} size="xs" />
            </button>
            <button
              type="button"
              onClick={() => onForward(message)}
              className="text-stone transition-colors duration-150 hover:text-clay"
              aria-label="Forward"
            >
              <Icon icon={Forward} size="xs" />
            </button>
            {isMine && message.type === 'text' && (
              <button
                type="button"
                onClick={() => {
                  setEditText(message.text ?? '');
                  setIsEditing(true);
                }}
                className="text-stone transition-colors duration-150 hover:text-clay"
                aria-label="Edit"
              >
                <Icon icon={Pencil} size="xs" />
              </button>
            )}
            {isMine && (
              <button
                type="button"
                onClick={() => onDelete(message.id)}
                className="text-stone transition-colors duration-150 hover:text-terracotta"
                aria-label="Delete"
              >
                <Icon icon={Trash2} size="xs" />
              </button>
            )}
            {showEmoji && (
              <div className="absolute bottom-6 right-0 z-10">
                <EmojiPicker
                  onPick={(emoji) => {
                    onReact(message.id, emoji);
                    setShowEmoji(false);
                  }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
