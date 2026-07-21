import { UserRole } from '@sawaar/shared';
import type { IUserRepository } from '@interfaces/user-repository.interface';
import type { IProfileRepository } from '@interfaces/profile-repository.interface';
import type { IEmailService } from '@interfaces/email-service.interface';
import { userRepository } from '@repositories/user.repository';
import { profileRepository } from '@repositories/profile.repository';
import { emailService } from '@services/email.service';
import { toPublicUserDto, type PublicUserDto } from '@services/user.service';
import { ApiError } from '@utils/ApiError';
import { hashValue, compareValue } from '@utils/hash';
import { signAccessToken, signRefreshToken, verifyRefreshToken, type JwtPayload } from '@utils/jwt';
import { generateSecureToken, hashToken } from '@utils/token';
import { env } from '@config/env';
import type { ProfileType } from '@models/profile.model';
import type { RegisterDto, LoginDto } from '@validators/auth.dto';
import { emitAppEvent } from '@events/app-events';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  user: PublicUserDto;
  tokens: AuthTokens;
}

export class AuthService {
  constructor(
    private readonly userRepo: IUserRepository = userRepository,
    private readonly profileRepo: IProfileRepository = profileRepository,
    private readonly emailSvc: IEmailService = emailService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResult> {
    const [emailTaken, usernameTaken] = await Promise.all([
      this.userRepo.findByEmail(dto.email),
      this.userRepo.findByUsername(dto.username),
    ]);

    if (emailTaken) {
      throw ApiError.conflict('An account with this email already exists');
    }
    if (usernameTaken) {
      throw ApiError.conflict('This username is already taken');
    }

    const passwordHash = await hashValue(dto.password);
    const role = dto.role === 'recruiter' ? UserRole.RECRUITER : UserRole.DESIGNER;

    const user = await this.userRepo.create({
      name: dto.name,
      username: dto.username,
      email: dto.email,
      passwordHash,
      role,
    });

    const profileType: ProfileType = role === UserRole.RECRUITER ? 'recruiter' : 'designer';
    await this.profileRepo.create({
      userId: user._id,
      profileType,
      displayName: dto.name,
    });

    await this.issueEmailVerification(user.id as string, user.email, user.name);
    emitAppEvent('auth.welcome', { userId: user.id as string });

    const tokens = await this.issueTokenPair(user.id as string, user.role);

    return { user: toPublicUserDto(user), tokens };
  }

  async login(dto: LoginDto): Promise<AuthResult> {
    const user = await this.userRepo.findByEmailWithSecrets(dto.email);
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (user.isSuspended) {
      throw ApiError.forbidden(user.suspendedReason ?? 'This account has been suspended');
    }

    const passwordMatches = await compareValue(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    await this.userRepo.updateLastLoginAt(user.id as string);

    const tokens = await this.issueTokenPair(user.id as string, user.role);

    return { user: toPublicUserDto(user), tokens };
  }

  /**
   * Rotates the refresh token on every use and detects reuse of an
   * already-rotated token (a signal the token was stolen/replayed) by
   * invalidating the whole session rather than silently rejecting one request —
   * see docs/BACKEND_SPEC.md § 6.
   */
  async refresh(providedRefreshToken: string): Promise<AuthTokens> {
    let payload: JwtPayload;
    try {
      payload = verifyRefreshToken(providedRefreshToken);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }

    const providedHash = hashToken(providedRefreshToken);
    const user = await this.userRepo.findByRefreshTokenHash(providedHash);

    if (!user || user.id !== payload.sub) {
      await this.userRepo.setRefreshTokenHash(payload.sub, null);
      throw ApiError.unauthorized('Refresh token has been invalidated — please log in again');
    }

    if (user.isSuspended) {
      throw ApiError.forbidden('This account has been suspended');
    }

    return this.issueTokenPair(user.id as string, user.role);
  }

  async logout(userId: string): Promise<void> {
    await this.userRepo.setRefreshTokenHash(userId, null);
  }

  /** Never reveals whether an account exists for the given email — no user enumeration. */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.userRepo.findByEmail(email);
    if (!user) {
      return;
    }

    const { token, tokenHash } = generateSecureToken();
    const expiresAt = new Date(Date.now() + env.PASSWORD_RESET_TOKEN_EXPIRY_MINUTES * 60_000);

    await this.userRepo.setPasswordResetToken(user.id as string, tokenHash, expiresAt);
    await this.emailSvc.sendPasswordResetEmail(user.email, user.name, token);
  }

  async resetPassword(rawToken: string, newPassword: string): Promise<void> {
    const tokenHash = hashToken(rawToken);
    const user = await this.userRepo.findByPasswordResetTokenHash(tokenHash);
    if (!user) {
      throw ApiError.badRequest('Reset token is invalid or has expired');
    }

    const passwordHash = await hashValue(newPassword);
    await this.userRepo.updatePasswordHash(user.id as string, passwordHash);
    await this.userRepo.clearPasswordResetToken(user.id as string);
    // Force re-login on every device after a password reset.
    await this.userRepo.setRefreshTokenHash(user.id as string, null);
    emitAppEvent('auth.password_changed', { userId: user.id as string });
  }

  async verifyEmail(rawToken: string): Promise<void> {
    const tokenHash = hashToken(rawToken);
    const user = await this.userRepo.findByEmailVerificationTokenHash(tokenHash);
    if (!user) {
      throw ApiError.badRequest('Verification token is invalid or has expired');
    }

    await this.userRepo.markEmailVerified(user.id as string);
    emitAppEvent('auth.email_verified', { userId: user.id as string });
  }

  /** Silently no-ops for unknown emails or already-verified accounts — no enumeration. */
  async resendVerification(email: string): Promise<void> {
    const user = await this.userRepo.findByEmail(email);
    if (!user || user.isVerified) {
      return;
    }

    await this.issueEmailVerification(user.id as string, user.email, user.name);
  }

  private async issueEmailVerification(userId: string, email: string, name: string): Promise<void> {
    const { token, tokenHash } = generateSecureToken();
    const expiresAt = new Date(Date.now() + env.EMAIL_VERIFICATION_TOKEN_EXPIRY_MINUTES * 60_000);

    await this.userRepo.setEmailVerificationToken(userId, tokenHash, expiresAt);
    await this.emailSvc.sendVerificationEmail(email, name, token);
  }

  private async issueTokenPair(userId: string, role: UserRole): Promise<AuthTokens> {
    const accessToken = signAccessToken({ sub: userId, role });
    const refreshToken = signRefreshToken({ sub: userId, role });

    await this.userRepo.setRefreshTokenHash(userId, hashToken(refreshToken));

    return { accessToken, refreshToken };
  }
}

export const authService = new AuthService();
