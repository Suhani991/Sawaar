/**
 * Abstraction over the email provider. The Auth epic ships a console-logging
 * implementation (services/email.service.ts); swapping in a real provider
 * (SendGrid, SES, Nodemailer+SMTP) later means implementing this interface
 * once, with zero changes to AuthService, which only ever depends on this type.
 */
export interface IEmailService {
  sendVerificationEmail(to: string, name: string, token: string): Promise<void>;
  sendPasswordResetEmail(to: string, name: string, token: string): Promise<void>;
}
