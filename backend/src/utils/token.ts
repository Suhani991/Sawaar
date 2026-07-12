import crypto from 'node:crypto';

/**
 * For high-entropy random tokens (email verification, password reset) — distinct
 * from utils/hash.ts, which is specifically bcrypt for low-entropy user passwords.
 * A fast SHA-256 digest is appropriate here: the token already has 256 bits of
 * randomness, so there's no brute-force risk to defend against with a slow hash,
 * and the raw token itself is the secret handed to the user (never stored).
 */
export function generateSecureToken(): { token: string; tokenHash: string } {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
