import type { UserRole } from '@sawaar/shared';
import { UserModel, type UserDocument } from '@models/user.model';
import type {
  AdminUserFilters,
  AdminUserListResult,
  CreateUserInput,
  IUserRepository,
} from '@interfaces/user-repository.interface';
import type { NormalizedPagination } from '@utils/pagination';
import { escapeRegex } from '@utils/text';

const SECRET_FIELDS =
  '+passwordHash +refreshTokenHash +emailVerificationTokenHash +emailVerificationExpires +passwordResetTokenHash +passwordResetExpires';

export class UserRepository implements IUserRepository {
  async create(input: CreateUserInput): Promise<UserDocument> {
    return UserModel.create(input);
  }

  async findById(id: string): Promise<UserDocument | null> {
    return UserModel.findById(id);
  }

  async findByEmailWithSecrets(email: string): Promise<UserDocument | null> {
    return UserModel.findOne({ email: email.toLowerCase() }).select(SECRET_FIELDS);
  }

  async findByEmail(email: string): Promise<UserDocument | null> {
    return UserModel.findOne({ email: email.toLowerCase() });
  }

  async findByUsername(username: string): Promise<UserDocument | null> {
    return UserModel.findOne({ username: username.toLowerCase() });
  }

  async findByIds(ids: string[]): Promise<UserDocument[]> {
    if (ids.length === 0) {
      return [];
    }
    return UserModel.find({ _id: { $in: ids } });
  }

  async setRefreshTokenHash(userId: string, refreshTokenHash: string | null): Promise<void> {
    await UserModel.updateOne({ _id: userId }, { $set: { refreshTokenHash } });
  }

  async findByRefreshTokenHash(refreshTokenHash: string): Promise<UserDocument | null> {
    return UserModel.findOne({ refreshTokenHash }).select('+refreshTokenHash');
  }

  async setPasswordResetToken(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      { $set: { passwordResetTokenHash: tokenHash, passwordResetExpires: expiresAt } },
    );
  }

  async findByPasswordResetTokenHash(tokenHash: string): Promise<UserDocument | null> {
    return UserModel.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpires');
  }

  async clearPasswordResetToken(userId: string): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      { $set: { passwordResetTokenHash: null, passwordResetExpires: null } },
    );
  }

  async updatePasswordHash(userId: string, passwordHash: string): Promise<void> {
    await UserModel.updateOne({ _id: userId }, { $set: { passwordHash } });
  }

  async setEmailVerificationToken(
    userId: string,
    tokenHash: string,
    expiresAt: Date,
  ): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      { $set: { emailVerificationTokenHash: tokenHash, emailVerificationExpires: expiresAt } },
    );
  }

  async findByEmailVerificationTokenHash(tokenHash: string): Promise<UserDocument | null> {
    return UserModel.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationTokenHash +emailVerificationExpires');
  }

  async markEmailVerified(userId: string): Promise<void> {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          isVerified: true,
          emailVerificationTokenHash: null,
          emailVerificationExpires: null,
        },
      },
    );
  }

  async updateLastLoginAt(userId: string): Promise<void> {
    await UserModel.updateOne({ _id: userId }, { $set: { lastLoginAt: new Date() } });
  }

  async countCreatedBetween(start: Date, end: Date): Promise<number> {
    return UserModel.countDocuments({ createdAt: { $gte: start, $lt: end } });
  }

  async listAdmin(filters: AdminUserFilters, pagination: NormalizedPagination): Promise<AdminUserListResult> {
    const query = buildAdminUserQuery(filters);

    const [items, totalItems] = await Promise.all([
      UserModel.find(query).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit),
      UserModel.countDocuments(query),
    ]);

    return { items, totalItems };
  }

  async setSuspended(userId: string, isSuspended: boolean, reason: string | null): Promise<UserDocument | null> {
    return UserModel.findByIdAndUpdate(
      userId,
      { $set: { isSuspended, suspendedReason: isSuspended ? reason : null } },
      { new: true },
    );
  }

  async setRole(userId: string, role: UserRole): Promise<UserDocument | null> {
    return UserModel.findByIdAndUpdate(userId, { $set: { role } }, { new: true });
  }

  async setVerified(userId: string, isVerified: boolean): Promise<UserDocument | null> {
    return UserModel.findByIdAndUpdate(userId, { $set: { isVerified } }, { new: true });
  }

  async deleteById(userId: string): Promise<void> {
    await UserModel.deleteOne({ _id: userId });
  }

  async count(filters: AdminUserFilters): Promise<number> {
    return UserModel.countDocuments(buildAdminUserQuery(filters));
  }

  async countActiveSince(since: Date): Promise<number> {
    return UserModel.countDocuments({ lastLoginAt: { $gte: since } });
  }
}

function buildAdminUserQuery(filters: AdminUserFilters): Record<string, unknown> {
  const query: Record<string, unknown> = {};
  if (filters.role) {
    query.role = filters.role;
  }
  if (filters.isSuspended !== undefined) {
    query.isSuspended = filters.isSuspended;
  }
  if (filters.isVerified !== undefined) {
    query.isVerified = filters.isVerified;
  }
  if (filters.q) {
    const pattern = new RegExp(escapeRegex(filters.q.trim()), 'i');
    query.$or = [{ name: pattern }, { username: pattern }, { email: pattern }];
  }
  return query;
}

export const userRepository = new UserRepository();
