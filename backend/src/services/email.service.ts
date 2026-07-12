import { env } from '@config/env';
import { logger } from '@utils/logger';
import type { IEmailService } from '@interfaces/email-service.interface';

/**
 * Mock provider for the Auth epic: logs what would be sent instead of calling a
 * real email API. Implements IEmailService so AuthService is written against
 * the interface only — swapping in a real provider later never touches AuthService.
 */
export class ConsoleEmailService implements IEmailService {
  async sendVerificationEmail(to: string, name: string, token: string): Promise<void> {
    const link = `${env.CLIENT_URL}/verify-email/${token}`;
    logger.info('[email:mock] Verification email', { to, name, link });
  }

  async sendPasswordResetEmail(to: string, name: string, token: string): Promise<void> {
    const link = `${env.CLIENT_URL}/reset-password/${token}`;
    logger.info('[email:mock] Password reset email', { to, name, link });
  }
}

export const emailService = new ConsoleEmailService();
