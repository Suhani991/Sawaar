import { useState } from 'react';
import { cn } from '@utils/cn';
import { AttachmentPreview } from '@components/messaging/AttachmentPreview';
import { SharePreviewCard } from '@components/messaging/SharePreviewCard';
import { ReactionBar } from '@components/messaging/ReactionBar';
import { EmojiPicker } from '@components/messaging/EmojiPicker';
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
        <span className="mb-0.5 px-1 text-[11px] text-ivory-500">{message.sender.displayName}</span>
      )}

      <div className={cn('flex items-end gap-2', isMine ? 'flex-row-reverse' : 'flex-row')}>
        <div
          className={cn(
            'max-w-md rounded-2xl px-3 py-2 text-sm',
            isMine ? 'bg-gold-500/20 text-ivory-50' : 'bg-obsidian-700 text-ivory-100',
            message.isDeleted && 'italic text-ivory-500',
          )}
        >
          {message.isForwarded && !message.isDeleted && (
            <p className="mb-1 text-[10px] uppercase tracking-wide text-ivory-500">Forwarded</p>
          )}

          {message.replyTo && !message.isDeleted && (
            <div className="mb-1 border-l-2 border-gold-500/50 pl-2 text-xs text-ivory-400">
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
                className="min-h-[3rem] w-64 rounded-md bg-obsidian-800 p-2 text-sm text-ivory-50 focus:outline-none"
              />
              <div className="flex gap-2 text-xs">
                <button type="button" onClick={saveEdit} className="text-gold-300 hover:underline">
                  Save
                </button>
                <button type="button" onClick={() => setIsEditing(false)} className="text-ivory-500 hover:underline">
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

          <div className={cn('mt-0.5 flex items-center gap-1 text-[10px] text-ivory-500', isMine && 'justify-end')}>
            <span>{formatTime(message.createdAt)}</span>
            {message.isEdited && !message.isDeleted && <span>· edited</span>}
            {isMine && !message.isDeleted && <span>{seen ? '✓✓' : '✓'}</span>}
          </div>

          <ReactionBar reactions={message.reactions} onToggle={(emoji) => onReact(message.id, emoji)} />
        </div>

        {!message.isDeleted && (
          <div className="relative flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
            <button
              type="button"
              onClick={() => setShowEmoji((value) => !value)}
              className="text-xs text-ivory-500 hover:text-gold-300"
              aria-label="React"
            >
              😊
            </button>
            <button
              type="button"
              onClick={() => onReply(message)}
              className="text-xs text-ivory-500 hover:text-gold-300"
              aria-label="Reply"
            >
              ↩
            </button>
            <button
              type="button"
              onClick={() => onForward(message)}
              className="text-xs text-ivory-500 hover:text-gold-300"
              aria-label="Forward"
            >
              ➦
            </button>
            {isMine && message.type === 'text' && (
              <button
                type="button"
                onClick={() => {
                  setEditText(message.text ?? '');
                  setIsEditing(true);
                }}
                className="text-xs text-ivory-500 hover:text-gold-300"
                aria-label="Edit"
              >
                ✎
              </button>
            )}
            {isMine && (
              <button
                type="button"
                onClick={() => onDelete(message.id)}
                className="text-xs text-ivory-500 hover:text-red-400"
                aria-label="Delete"
              >
                🗑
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
