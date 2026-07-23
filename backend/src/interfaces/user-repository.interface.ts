import type { UserRole } from '@sawaar/shared';
import type { IUser, UserDocument } from '@models/user.model';
import type { NormalizedPagination } from '@utils/pagination';

export type CreateUserInput = Pick<IUser, 'name' | 'username' | 'email' | 'passwordHash' | 'role'>;

/** Sprint 16 (Admin Panel) — the User Management table's filter/search set. */
export interface AdminUserFilters {
  role?: UserRole;
  isSuspended?: boolean;
  isVerified?: boolean;
  /** Matches name, username, or email — case-insensitive substring. */
  q?: string;
}

export interface AdminUserListResult {
  items: UserDocument[];
  totalItems: number;
}

/**
 * Contract AuthService/UserService depend on. The concrete implementation
 * (repositories/user.repository.ts) is the only file allowed to import the
 * Mongoose User model — see docs/BACKEND_SPEC.md § 5.
 */
export interface IUserRepository {
  create(input: CreateUserInput): Promise<UserDocument>;
  findById(id: string): Promise<UserDocument | null>;
  /** Includes select:false secret fields (passwordHash, token hashes) — used for login/refresh/reset flows. */
  findByEmailWithSecrets(email: string): Promise<UserDocument | null>;
  findByEmail(email: string): Promise<UserDocument | null>;
  findByUsername(username: string): Promise<UserDocument | null>;
  /** Batch lookup — used to join usernames/names into profile search results without an N+1 query per row. */
  findByIds(ids: string[]): Promise<UserDocument[]>;

  setRefreshTokenHash(userId: string, refreshTokenHash: string | null): Promise<void>;
  findByRefreshTokenHash(refreshTokenHash: string): Promise<UserDocument | null>;

  setPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  findByPasswordResetTokenHash(tokenHash: string): Promise<UserDocument | null>;
  clearPasswordResetToken(userId: string): Promise<void>;
  updatePasswordHash(userId: string, passwordHash: string): Promise<void>;

  setEmailVerificationToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void>;
  findByEmailVerificationTokenHash(tokenHash: string): Promise<UserDocument | null>;
  markEmailVerified(userId: string): Promise<void>;

  updateLastLoginAt(userId: string): Promise<void>;

  /** Sprint 15 (Analytics) — "Community Growth": new signups within a bucket. */
  countCreatedBetween(start: Date, end: Date): Promise<number>;

  // ---- Sprint 16 (Admin Panel) ----
  /** The User Management table — server-side filtered, searched, and paginated. */
  listAdmin(filters: AdminUserFilters, pagination: NormalizedPagination): Promise<AdminUserListResult>;
  setSuspended(userId: string, isSuspended: boolean, reason: string | null): Promise<UserDocument | null>;
  setRole(userId: string, role: UserRole): Promise<UserDocument | null>;
  setVerified(userId: string, isVerified: boolean): Promise<UserDocument | null>;
  deleteById(userId: string): Promise<void>;
  /** Dashboard KPI: total accounts, or scoped by role/suspension via `filters`. */
  count(filters: AdminUserFilters): Promise<number>;
  /** Dashboard KPI: "Daily Active Users" — accounts whose last login falls on/after `since`. */
  countActiveSince(since: Date): Promise<number>;
}
