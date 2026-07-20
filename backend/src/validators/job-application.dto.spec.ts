import { describe, it, expect } from 'vitest';
import {
  createApplicationSchema,
  listApplicantsQuerySchema,
  updateApplicationStatusSchema,
} from '@validators/job-application.dto';

describe('createApplicationSchema', () => {
  it('accepts an empty body (no cover note or attached project required)', () => {
    expect(createApplicationSchema.safeParse({}).success).toBe(true);
  });

  it('accepts a cover note and attached portfolio project id', () => {
    const result = createApplicationSchema.safeParse({
      coverNote: 'I would love to join your team.',
      attachedPortfolioProjectId: '507f1f77bcf86cd799439011',
    });
    expect(result.success).toBe(true);
  });

  it('rejects an invalid portfolio project id', () => {
    const result = createApplicationSchema.safeParse({ attachedPortfolioProjectId: 'not-an-id' });
    expect(result.success).toBe(false);
  });

  it('rejects unknown fields (mass-assignment guard on status/matchScore/etc.)', () => {
    const result = createApplicationSchema.safeParse({ status: 'accepted' });
    expect(result.success).toBe(false);
  });
});

describe('updateApplicationStatusSchema', () => {
  it('accepts a valid pipeline stage transition', () => {
    expect(updateApplicationStatusSchema.safeParse({ status: 'shortlisted' }).success).toBe(true);
  });

  it('rejects an invalid pipeline stage', () => {
    expect(updateApplicationStatusSchema.safeParse({ status: 'not_a_stage' }).success).toBe(false);
  });

  it('accepts a null interviewAt to clear a scheduled interview', () => {
    expect(updateApplicationStatusSchema.safeParse({ interviewAt: null }).success).toBe(true);
  });

  it('accepts recruiter-private notes', () => {
    expect(updateApplicationStatusSchema.safeParse({ notes: 'Strong technical interview.' }).success).toBe(true);
  });
});

describe('listApplicantsQuerySchema', () => {
  it('accepts an optional status filter alongside cursor pagination fields', () => {
    const result = listApplicantsQuerySchema.safeParse({ status: 'interview_scheduled', limit: '10' });
    expect(result.success).toBe(true);
  });

  it('rejects an invalid status filter', () => {
    expect(listApplicantsQuerySchema.safeParse({ status: 'bogus' }).success).toBe(false);
  });
});
