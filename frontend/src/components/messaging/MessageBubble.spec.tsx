import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MessageBubble } from '@components/messaging/MessageBubble';
import type { Message } from '@/types/messaging.types';

const baseMessage: Message = {
  id: 'msg-1',
  conversationId: 'conv-1',
  sender: { userId: 'user-1', username: 'aria', displayName: 'Aria Voss', headline: null, photoUrl: null },
  type: 'text',
  text: 'Hello from the atelier',
  sharePreview: null,
  attachments: [],
  reactions: [],
  replyTo: null,
  isForwarded: false,
  isEdited: false,
  editedAt: null,
  isDeleted: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const noop = () => undefined;

function renderBubble(message: Message = baseMessage, overrides: Partial<Parameters<typeof MessageBubble>[0]> = {}) {
  return render(
    <MessageBubble
      message={message}
      isMine={false}
      isGroup={false}
      seen={false}
      onReact={vi.fn()}
      onReply={noop}
      onForward={noop}
      onEdit={noop}
      onDelete={noop}
      {...overrides}
    />,
  );
}

describe('MessageBubble', () => {
  it('renders the message text', () => {
    renderBubble();
    expect(screen.getByText('Hello from the atelier')).toBeInTheDocument();
  });

  it('shows a tombstone for a deleted message instead of its text', () => {
    renderBubble({ ...baseMessage, isDeleted: true, text: null });
    expect(screen.getByText('This message was deleted')).toBeInTheDocument();
    expect(screen.queryByText('Hello from the atelier')).not.toBeInTheDocument();
  });

  it('renders reactions and toggles one when clicked', () => {
    const onReact = vi.fn();
    renderBubble({ ...baseMessage, reactions: [{ emoji: '🔥', count: 2, reactedByMe: false }] }, { onReact });
    fireEvent.click(screen.getByText('🔥 2'));
    expect(onReact).toHaveBeenCalledWith('msg-1', '🔥');
  });

  it('marks an edited message', () => {
    renderBubble({ ...baseMessage, isEdited: true });
    expect(screen.getByText('· edited')).toBeInTheDocument();
  });

  it('shows a double-check once my message has been seen', () => {
    renderBubble(baseMessage, { isMine: true, seen: true });
    expect(screen.getByLabelText('Seen')).toBeInTheDocument();
  });
});
