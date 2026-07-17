import { describe, it, expect } from 'vitest';
import { Types } from 'mongoose';
import { createCommentSchema, updateCommentSchema, bookmarkFeedQuerySchema } from '@validators/interaction.dto';

describe('createCommentSchema', () => {
  it('accepts a valid top-level comment', () => {
    expect(createCommentSchema.safeParse({ text: 'Great work!' }).success).toBe(true);
  });

  it('accepts a reply with a valid parentCommentId', () => {
    const result = createCommentSchema.safeParse({
      text: 'Agreed',
      parentCommentId: new Types.ObjectId().toString(),
    });
    expect(result.success).toBe(true);
  });

  it('rejects empty text', () => {
    expect(createCommentSchema.safeParse({ text: '' }).success).toBe(false);
  });

  it('rejects an invalid parentCommentId', () => {
    expect(createCommentSchema.safeParse({ text: 'hi', parentCommentId: 'not-an-id' }).success).toBe(false);
  });

  it('rejects unknown fields', () => {
    expect(createCommentSchema.safeParse({ text: 'hi', likesCount: 5 }).success).toBe(false);
  });
});

describe('updateCommentSchema', () => {
  it('requires non-empty text', () => {
    expect(updateCommentSchema.safeParse({ text: '' }).success).toBe(false);
    expect(updateCommentSchema.safeParse({ text: 'edited' }).success).toBe(true);
  });
});

describe('bookmarkFeedQuerySchema', () => {
  it('accepts an empty query', () => {
    expect(bookmarkFeedQuerySchema.safeParse({}).success).toBe(true);
  });

  it('rejects an invalid targetType', () => {
    expect(bookmarkFeedQuerySchema.safeParse({ targetType: 'comment' }).success).toBe(false);
  });
});
