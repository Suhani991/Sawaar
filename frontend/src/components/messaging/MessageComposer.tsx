import { useRef, useState } from 'react';
import { Paperclip, SendHorizontal, X } from 'lucide-react';
import { Button } from '@components/ui/Button';
import { Icon } from '@design-system/components';
import type { Message } from '@/types/messaging.types';

interface MessageComposerProps {
  replyTo: Message | null;
  onCancelReply: () => void;
  onSendText: (text: string) => void;
  onSendFiles: (files: File[], text: string) => void;
  onTyping: (isTyping: boolean) => void;
}

const TYPING_IDLE_MS = 2000;

export function MessageComposer({ replyTo, onCancelReply, onSendText, onSendFiles, onTyping }: MessageComposerProps) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isTypingRef = useRef(false);

  function stopTyping(): void {
    if (isTypingRef.current) {
      isTypingRef.current = false;
      onTyping(false);
    }
    if (typingTimer.current) {
      clearTimeout(typingTimer.current);
    }
  }

  function handleChange(value: string): void {
    setText(value);
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onTyping(true);
    }
    if (typingTimer.current) {
      clearTimeout(typingTimer.current);
    }
    typingTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS);
  }

  function handleSend(): void {
    const trimmed = text.trim();
    if (files.length > 0) {
      onSendFiles(files, trimmed);
      setFiles([]);
      setText('');
    } else if (trimmed) {
      onSendText(trimmed);
      setText('');
    }
    stopTyping();
  }

  return (
    <div className="border-t border-beige p-3">
      {replyTo && (
        <div className="mb-2 flex items-center justify-between rounded-lg bg-linen/70 px-3 py-1.5 text-xs text-stone">
          <span className="truncate">Replying to: {replyTo.text ?? 'Attachment'}</span>
          <button
            type="button"
            onClick={onCancelReply}
            aria-label="Cancel reply"
            className="ml-2 text-stone transition-colors duration-150 hover:text-terracotta"
          >
            <Icon icon={X} size="xs" />
          </button>
        </div>
      )}

      {files.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-stone">
          {files.map((file) => (
            <span key={file.name} className="flex items-center gap-1 rounded-full bg-sand px-2.5 py-1">
              <Icon icon={Paperclip} size="xs" /> {file.name}
            </span>
          ))}
          <button
            type="button"
            onClick={() => setFiles([])}
            className="text-stone transition-colors duration-150 hover:text-terracotta"
          >
            clear
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="pb-2 text-stone transition-colors duration-150 hover:text-clay"
          aria-label="Attach files"
        >
          <Icon icon={Paperclip} size="md" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(event) => setFiles(Array.from(event.target.files ?? []).slice(0, 5))}
        />
        <textarea
          value={text}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              handleSend();
            }
          }}
          placeholder="Write a message…"
          aria-label="Message"
          rows={1}
          className="max-h-32 flex-1 resize-none rounded-xl border border-beige bg-linen/80 px-3 py-2 text-sm text-charcoal placeholder:text-stone transition-colors duration-150 focus:border-clay focus:outline-none"
        />
        <Button
          onClick={handleSend}
          disabled={!text.trim() && files.length === 0}
          aria-label="Send message"
          className="!h-10 !w-10 shrink-0 !rounded-full !p-0 active:scale-90"
        >
          <Icon icon={SendHorizontal} size="sm" />
        </Button>
      </div>
    </div>
  );
}
