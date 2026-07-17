import { HashtagModel, type HashtagDocument } from '@models/hashtag.model';
import type { IHashtagRepository } from '@interfaces/hashtag-repository.interface';

export class HashtagRepository implements IHashtagRepository {
  async applyDelta(tags: string[], delta: number, at: Date): Promise<void> {
    if (tags.length === 0) {
      return;
    }
    await Promise.all(
      tags.map((tag) =>
        HashtagModel.findOneAndUpdate(
          { tag: tag.toLowerCase() },
          { $inc: { postsCount: delta }, $set: { lastUsedAt: at } },
          { upsert: true },
        ),
      ),
    );
  }

  async findTrending(limit: number): Promise<HashtagDocument[]> {
    return HashtagModel.find({ postsCount: { $gt: 0 } }).sort({ postsCount: -1 }).limit(limit);
  }
}

export const hashtagRepository = new HashtagRepository();
