import type { HashtagDocument } from '@models/hashtag.model';

export interface IHashtagRepository {
  /** Upserts each tag, adjusting its postsCount by `delta` (+1 on post create, -1 on delete). */
  applyDelta(tags: string[], delta: number, at: Date): Promise<void>;
  findTrending(limit: number): Promise<HashtagDocument[]>;
}
