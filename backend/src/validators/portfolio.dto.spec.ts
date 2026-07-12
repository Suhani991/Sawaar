import { describe, it, expect } from 'vitest';
import {
  createProjectSchema,
  listPublicProjectsQuerySchema,
  reorderMediaSchema,
  updateProjectSchema,
} from '@validators/portfolio.dto';

describe('createProjectSchema', () => {
  const valid = {
    title: 'Monsoon Collection',
    category: 'Streetwear',
    tags: ['sustainable', 'monsoon'],
    visibility: 'public',
  };

  it('accepts a valid payload', () => {
    expect(createProjectSchema.safeParse(valid).success).toBe(true);
  });

  it('requires a category', () => {
    const { category: _category, ...rest } = valid;
    expect(createProjectSchema.safeParse(rest).success).toBe(false);
  });

  it('rejects an invalid visibility value', () => {
    const result = createProjectSchema.safeParse({ ...valid, visibility: 'everyone' });
    expect(result.success).toBe(false);
  });

  it('rejects more than 20 tags', () => {
    const tags = Array.from({ length: 21 }, (_, i) => `tag-${i}`);
    expect(createProjectSchema.safeParse({ ...valid, tags }).success).toBe(false);
  });

  it('rejects unknown fields (mass-assignment guard on mediaCount/likesCount/etc.)', () => {
    const result = createProjectSchema.safeParse({ ...valid, likesCount: 999 });
    expect(result.success).toBe(false);
  });
});

describe('updateProjectSchema', () => {
  it('accepts a partial update with a single field', () => {
    expect(updateProjectSchema.safeParse({ title: 'New Title' }).success).toBe(true);
  });

  it('accepts an empty object (no-op update)', () => {
    expect(updateProjectSchema.safeParse({}).success).toBe(true);
  });
});

describe('listPublicProjectsQuerySchema', () => {
  it('splits a comma-separated tags query param into an array', () => {
    const result = listPublicProjectsQuerySchema.safeParse({ tags: 'silk, hand-embroidered' });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual(['silk', 'hand-embroidered']);
    }
  });
});

describe('reorderMediaSchema', () => {
  it('accepts a list of valid ObjectId-shaped ids', () => {
    const result = reorderMediaSchema.safeParse({
      mediaIds: ['507f1f77bcf86cd799439011', '507f1f77bcf86cd799439012'],
    });
    expect(result.success).toBe(true);
  });

  it('rejects an empty list', () => {
    expect(reorderMediaSchema.safeParse({ mediaIds: [] }).success).toBe(false);
  });

  it('rejects a malformed id', () => {
    expect(reorderMediaSchema.safeParse({ mediaIds: ['not-an-id'] }).success).toBe(false);
  });
});
