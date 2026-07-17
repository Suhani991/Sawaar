import { describe, it, expect } from 'vitest';
import { createPostSchema, feedQuerySchema, searchPostsQuerySchema, updatePostSchema } from '@validators/post.dto';

describe('createPostSchema', () => {
  const valid = { postType: 'fashion_showcase', text: 'A new look #couture' };

  it('accepts a valid payload', () => {
    expect(createPostSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an invalid postType', () => {
    expect(createPostSchema.safeParse({ ...valid, postType: 'not_a_type' }).success).toBe(false);
  });

  it('rejects an invalid visibility value', () => {
    expect(createPostSchema.safeParse({ ...valid, visibility: 'friends' }).success).toBe(false);
  });

  it('rejects unknown fields (mass-assignment guard on likesCount/trendingScore/etc.)', () => {
    expect(createPostSchema.safeParse({ ...valid, likesCount: 999 }).success).toBe(false);
  });

  it('requires postType', () => {
    const { postType: _postType, ...rest } = valid;
    expect(createPostSchema.safeParse(rest).success).toBe(false);
  });
});

describe('updatePostSchema', () => {
  it('does not accept a status field (publish is a dedicated endpoint)', () => {
    const result = updatePostSchema.safeParse({ text: 'edit', status: 'published' });
    expect(result.success).toBe(false);
  });

  it('accepts a partial edit', () => {
    expect(updatePostSchema.safeParse({ text: 'edit' }).success).toBe(true);
  });
});

describe('feedQuerySchema', () => {
  it('accepts an empty query', () => {
    expect(feedQuerySchema.safeParse({}).success).toBe(true);
  });

  it('rejects a limit above 50', () => {
    expect(feedQuerySchema.safeParse({ limit: '51' }).success).toBe(false);
  });
});

describe('searchPostsQuerySchema', () => {
  it('requires a non-empty q', () => {
    expect(searchPostsQuerySchema.safeParse({}).success).toBe(false);
    expect(searchPostsQuerySchema.safeParse({ q: 'denim' }).success).toBe(true);
  });
});
