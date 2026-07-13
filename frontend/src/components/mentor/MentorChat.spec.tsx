import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MentorChat } from '@components/mentor/MentorChat';
import { mentorApi } from '@/api/mentor.api';

vi.mock('@/api/mentor.api', () => ({
  mentorApi: {
    chat: vi.fn(),
    getTranscript: vi.fn(),
  },
}));

beforeEach(() => {
  vi.mocked(mentorApi.getTranscript).mockResolvedValue([]);
  vi.mocked(mentorApi.chat).mockResolvedValue({
    conversation: {
      id: 'conv-1',
      title: 'How do I improve?',
      messageCount: 1,
      lastMessageAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    },
    turn: {
      id: 'turn-1',
      prompt: 'How do I improve?',
      response: 'Add descriptions to your Monsoon project.',
      createdAt: new Date().toISOString(),
    },
  });
});

describe('MentorChat', () => {
  it('prompts the designer to ask something specific when the thread is empty', () => {
    render(<MentorChat conversationId={null} onConversationStarted={vi.fn()} />);
    expect(screen.getByText(/Ask Style Mentor about your work/i)).toBeInTheDocument();
  });

  it('sends a message and renders both the question and the grounded reply', async () => {
    render(<MentorChat conversationId={null} onConversationStarted={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Message Style Mentor'), {
      target: { value: 'How do I improve?' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() =>
      expect(screen.getByText('Add descriptions to your Monsoon project.')).toBeInTheDocument(),
    );
    expect(screen.getByText('How do I improve?')).toBeInTheDocument();
    expect(mentorApi.chat).toHaveBeenCalledWith('How do I improve?', undefined);
  });

  it('reports the new conversation id so the parent can continue the thread', async () => {
    const onConversationStarted = vi.fn();
    render(<MentorChat conversationId={null} onConversationStarted={onConversationStarted} />);

    fireEvent.change(screen.getByLabelText('Message Style Mentor'), {
      target: { value: 'Hi' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(onConversationStarted).toHaveBeenCalledWith('conv-1'));
  });

  it("restores the typed message when the mentor fails, so the designer doesn't lose it", async () => {
    vi.mocked(mentorApi.chat).mockRejectedValueOnce(new Error('boom'));
    render(<MentorChat conversationId={null} onConversationStarted={vi.fn()} />);

    const input = screen.getByLabelText('Message Style Mentor') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Any tips?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(screen.getByText(/could not reply/i)).toBeInTheDocument());
    expect(input.value).toBe('Any tips?');
  });

  it('loads an existing transcript when a conversation is selected', async () => {
    vi.mocked(mentorApi.getTranscript).mockResolvedValue([
      {
        id: 'turn-0',
        prompt: 'Earlier question',
        response: 'Earlier answer',
        createdAt: new Date().toISOString(),
      },
    ]);

    render(<MentorChat conversationId="conv-9" onConversationStarted={vi.fn()} />);

    await waitFor(() => expect(screen.getByText('Earlier answer')).toBeInTheDocument());
    expect(mentorApi.getTranscript).toHaveBeenCalledWith('conv-9');
  });
});
