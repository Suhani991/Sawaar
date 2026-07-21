import { useState } from 'react';
import { messageApi } from '@/api/message.api';
import { Card } from '@components/ui/Card';
import { getApiErrorMessage } from '@utils/apiError';
import type { Conversation, Message } from '@/types/messaging.types';

interface ForwardModalProps {
  message: Message;
  conversations: Conversation[];
  onClose: () => void;
  onForwarded: () => void;
}

export function ForwardModal({ message, conversations, onClose, onForwarded }: ForwardModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function forwardTo(conversationId: string): Promise<void> {
    setIsSubmitting(true);
    setError(null);
    try {
      await messageApi.forwardMessage(message.id, conversationId);
      onForwarded();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not forward the message.'));
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-obsidian-950/80 px-4 py-10">
      <Card className="w-full max-w-sm">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-gold-400">Forward to…</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="text-ivory-400 hover:text-ivory-100">
            ✕
          </button>
        </div>

        <div className="mt-4 max-h-72 space-y-1 overflow-y-auto">
          {conversations.map((conversation) => (
            <button
              key={conversation.id}
              type="button"
              disabled={isSubmitting}
              onClick={() => forwardTo(conversation.id)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition hover:bg-obsidian-800/60"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-obsidian-600 text-xs text-ivory-200">
                {conversation.title.slice(0, 1).toUpperCase()}
              </div>
              <span className="truncate text-sm text-ivory-100">{conversation.title}</span>
            </button>
          ))}
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
      </Card>
    </div>
  );
}
