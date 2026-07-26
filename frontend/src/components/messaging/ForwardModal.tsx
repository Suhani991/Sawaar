import { useState } from 'react';
import { messageApi } from '@/api/message.api';
import { Avatar, Modal } from '@design-system/components';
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
    <Modal isOpen onClose={onClose} title="Forward to…" size="sm">
      <div className="max-h-72 space-y-1 overflow-y-auto">
        {conversations.map((conversation) => (
          <button
            key={conversation.id}
            type="button"
            disabled={isSubmitting}
            onClick={() => forwardTo(conversation.id)}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-linen/60"
          >
            <Avatar src={conversation.avatarUrl} name={conversation.title} size="sm" />
            <span className="truncate text-sm text-charcoal">{conversation.title}</span>
          </button>
        ))}
      </div>

      {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}
    </Modal>
  );
}
