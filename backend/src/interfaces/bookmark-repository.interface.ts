import type { BookmarkDocument, BookmarkTargetType } from '@models/bookmark.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface IBookmarkRepository {
  create(userId: string, targetType: BookmarkTargetType, targetId: string): Promise<boolean>;
  remove(userId: string, targetType: BookmarkTargetType, targetId: string): Promise<boolean>;
  exists(userId: string, targetType: BookmarkTargetType, targetId: string): Promise<boolean>;
  findBookmarkedTargetIds(
    userId: string,
    targetType: BookmarkTargetType,
    targetIds: string[],
  ): Promise<Set<string>>;
  /**
   * "My bookmarks", newest first. Returns up to `fetchLimit` rows (the
   * service's over-fetch-by-one trick); cursor/hasMore derivation happens in
   * the service via utils/cursor-pagination.ts, not here.
   */
  listByUser(
    userId: string,
    targetType: BookmarkTargetType | undefined,
    cursor: CursorPayload | null,
    fetchLimit: number,
  ): Promise<BookmarkDocument[]>;
}
