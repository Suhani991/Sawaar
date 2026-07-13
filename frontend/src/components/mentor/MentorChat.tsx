import { useEffect, useRef, useState } from 'react';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { mentorApi } from '@/api/mentor.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { MentorTurn } from '@/types/mentor.types';

interface MentorChatProps {
  conversationId: string | null;
  onConversationStarted: (conversationId: string) => void;
}

/**
 * The grounded conversation. Turns are stored as prompt/response pairs server-side,
 * so a turn renders as two bubbles. The user's message is shown optimistically while
 * the mentor is thinking — the request round-trips through a model, so a spinner in
 * place of the reply is the honest representation of what's happening.
 */
export function MentorChat({ conversationId, onConversationStarted }: MentorChatProps) {
  const [turns, setTurns] = useState<MentorTurn[]>([]);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!conversationId) {
      setTurns([]);
      return;
    }
    setIsLoading(true);
    mentorApi
      .getTranscript(conversationId)
      .then(setTurns)
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load this conversation.')))
      .finally(() => setIsLoading(false));
  }, [conversationId]);

  useEffect(() => {
    // Auto-scroll is a progressive enhancement — guard the call rather than assume
    // the API exists (jsdom, and older embedded webviews, don't implement it).
    endRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [turns, pending]);

  async function handleSend(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const text = message.trim();
    if (!text || pending) {
      return;
    }

    setMessage('');
    setPending(text);
    setError(null);

    try {
      const result = await mentorApi.chat(text, conversationId ?? undefined);
      setTurns((current) => [...current, result.turn]);
      if (!conversationId) {
        onConversationStarted(result.conversation.id);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, 'Style Mentor could not reply. Please try again.'));
      setMessage(text); // don't lose what they typed
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex h-[32rem] flex-col">
      <div className="flex-1 overflow-y-auto pr-1">
        {isLoading ? (
          <Spinner label="Loading conversation…" />
        ) : turns.length === 0 && !pending ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="text-sm text-ivory-200">Ask Style Mentor about your work.</p>
            <p className="mt-2 max-w-sm text-xs text-ivory-600">
              It already knows your portfolio, your StyleSense tags and your TrendPulse score — so
              ask something specific, like “which project is weakest, and why?”
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {turns.map((turn) => (
              <div key={turn.id} className="flex flex-col gap-3">
                <Bubble role="you" text={turn.prompt} />
                <Bubble role="mentor" text={turn.response} />
              </div>
            ))}

            {pending && (
              <div className="flex flex-col gap-3">
                <Bubble role="you" text={pending} />
                <div className="glass-panel max-w-[85%] rounded-2xl p-3">
                  <Spinner label="Style Mentor is thinking…" />
                </div>
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      <form className="mt-4 flex gap-2" onSubmit={handleSend}>
        <input
          className="flex-1 rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50 placeholder:text-ivory-600 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
          placeholder="Ask about your portfolio, skills, or next career step…"
          value={message}
          maxLength={2000}
          onChange={(event) => setMessage(event.target.value)}
          aria-label="Message Style Mentor"
        />
        <Button type="submit" isLoading={Boolean(pending)} disabled={!message.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}

function Bubble({ role, text }: { role: 'you' | 'mentor'; text: string }) {
  const isYou = role === 'you';
  return (
    <div className={isYou ? 'flex justify-end' : 'flex justify-start'}>
      <div
        className={
          isYou
            ? 'max-w-[85%] rounded-2xl bg-gold-500/15 px-3.5 py-2.5 text-sm text-ivory-100 ring-1 ring-inset ring-gold-500/25'
            : 'glass-panel max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm text-ivory-200'
        }
      >
        {!isYou && <p className="mb-1 font-display text-xs text-gold-400">Style Mentor</p>}
        {text}
      </div>
    </div>
  );
}
