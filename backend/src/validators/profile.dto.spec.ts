import { describe, it, expect } from 'vitest';
import {
  createProfileSchema,
  searchProfilesQuerySchema,
  updateProfileSchema,
  usernameParamSchema,
} from '@validators/profile.dto';

describe('createProfileSchema', () => {
  it('accepts a valid payload', () => {
    const result = createProfileSchema.safeParse({
      profileType: 'designer',
      displayName: 'Ada Lovelace',
    });
    expect(result.success).toBe(true);
  });

  it('rejects an invalid profileType', () => {
    const result = createProfileSchema.safeParse({
      profileType: 'astronaut',
      displayName: 'Ada Lovelace',
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown fields (mass-assignment guard)', () => {
    const result = createProfileSchema.safeParse({
      profileType: 'designer',
      displayName: 'Ada Lovelace',
      followersCount: 999999,
    });
    expect(result.success).toBe(false);
  });
});

describe('updateProfileSchema', () => {
  it('accepts a partial update', () => {
    const result = updateProfileSchema.safeParse({ bio: 'Fashion designer from Mumbai.' });
    expect(result.success).toBe(true);
  });

  it('rejects an invalid phone number', () => {
    const result = updateProfileSchema.safeParse({ phone: 'not-a-phone-number!!!' });
    expect(result.success).toBe(false);
  });

  it('rejects more than 30 skills', () => {
    const skills = Array.from({ length: 31 }, (_, i) => `skill-${i}`);
    const result = updateProfileSchema.safeParse({ skills });
    expect(result.success).toBe(false);
  });

  it('rejects a non-URL social link', () => {
    const result = updateProfileSchema.safeParse({
      socialLinks: { instagram: 'not-a-url' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects an attempt to set denormalized counters directly (mass-assignment guard)', () => {
    const result = updateProfileSchema.safeParse({
      displayName: 'Ada',
      portfolioProjectsCount: 500,
    });
    expect(result.success).toBe(false);
  });

  it('rejects an attempt to set photoUrl directly (must go through the upload endpoint)', () => {
    const result = updateProfileSchema.safeParse({ photoUrl: 'https://evil.example/x.png' });
    expect(result.success).toBe(false);
  });
});

describe('searchProfilesQuerySchema', () => {
  it('splits a comma-separated skills query param into an array', () => {
    const result = searchProfilesQuerySchema.safeParse({
      skills: 'pattern making, sustainable design',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.skills).toEqual(['pattern making', 'sustainable design']);
    }
  });

  it('leaves skills undefined when the query param is absent', () => {
    const result = searchProfilesQuerySchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.skills).toBeUndefined();
    }
  });
});

describe('usernameParamSchema', () => {
  it('accepts a valid username', () => {
    expect(usernameParamSchema.safeParse({ username: 'ada_lovelace' }).success).toBe(true);
  });

  it('rejects an invalid username', () => {
    expect(usernameParamSchema.safeParse({ username: 'Ada Lovelace!' }).success).toBe(false);
  });
});
