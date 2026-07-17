import { BookmarkModel, type BookmarkDocument } from '@models/bookmark.model';
import type { BookmarkTargetType } from '@models/bookmark.model';
import type { IBookmarkRepository } from '@interfaces/bookmark-repository.interface';
import { cursorFilterDesc, type CursorPayload } from '@utils/cursor-pagination';

export class BookmarkRepository implements IBookmarkRepository {
  async create(userId: string, targetType: BookmarkTargetType, targetId: string): Promise<boolean> {
    try {
      await BookmarkModel.create({ userId, targetType, targetId });
      return true;
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        return false;
      }
      throw error;
    }
  }

  async remove(userId: string, targetType: BookmarkTargetType, targetId: string): Promise<boolean> {
    const result = await BookmarkModel.deleteOne({ userId, targetType, targetId });
    return result.deletedCount > 0;
  }

  async exists(userId: string, targetType: BookmarkTargetType, targetId: string): Promise<boolean> {
    const doc = await BookmarkModel.exists({ userId, targetType, targetId });
    return doc !== null;
  }

  async findBookmarkedTargetIds(
    userId: string,
    targetType: BookmarkTargetType,
    targetIds: string[],
  ): Promise<Set<string>> {
    if (targetIds.length === 0) {
      return new Set();
    }
    const rows = await BookmarkModel.find({ userId, targetType, targetId: { $in: targetIds } })
      .select('targetId')
      .lean();
    return new Set(rows.map((row) => row.targetId.toString()));
  }

  async listByUser(
    userId: string,
    targetType: BookmarkTargetType | undefined,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<BookmarkDocument[]> {
    const query: Record<string, unknown> = {
      userId,
      ...(targetType ? { targetType } : {}),
      ...cursorFilterDesc(cursor, 'createdAt', (v) => new Date(v)),
    };
    return BookmarkModel.find(query).sort({ createdAt: -1, _id: -1 }).limit(fetchLimit);
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
  }
}

export const bookmarkRepository = new BookmarkRepository();
