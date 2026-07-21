import { ApiError } from '@utils/ApiError';

export interface SocketAckResponse {
  ok: boolean;
  data?: unknown;
  error?: string;
}

/** The optional callback a client passes as the last arg of an emit. */
export type Ack = ((response: SocketAckResponse) => void) | undefined;

export function ackOk(ack: Ack, data?: unknown): void {
  ack?.({ ok: true, data });
}

export function ackError(ack: Ack, error: string): void {
  ack?.({ ok: false, error });
}

/** Surfaces an ApiError's message to the client; hides anything unexpected. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  return 'Something went wrong';
}
