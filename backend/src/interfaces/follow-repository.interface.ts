export interface IFollowRepository {
  /** Idempotent — returns false if the edge already existed (no duplicate created). */
  create(followerId: string, followingId: string): Promise<boolean>;
  /** Idempotent — returns false if there was nothing to remove. */
  remove(followerId: string, followingId: string): Promise<boolean>;
  exists(followerId: string, followingId: string): Promise<boolean>;
  /**
   * Every user this follower follows — feeds the Following feed query. Per
   * docs/BACKEND_SPEC.md § 1.5's own admission, this doesn't scale gracefully
   * past thousands of follows (a fan-out-on-write timeline is the eventual
   * fix); capped defensively, not solved.
   */
  listFollowingIds(followerId: string, limit: number): Promise<string[]>;
  /** Every user following this one — used to fan out "this recruiter/designer you follow just..." notifications. Capped, same reasoning as listFollowingIds. */
  listFollowerIds(followingId: string, limit: number): Promise<string[]>;
}
