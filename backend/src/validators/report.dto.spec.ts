import { describe, it, expect } from 'vitest';
import { Types } from 'mongoose';
import { createReportSchema } from '@validators/report.dto';

describe('createReportSchema', () => {
  const valid = { targetType: 'post', targetId: new Types.ObjectId().toString(), reason: 'spam' };

  it('accepts a valid payload', () => {
    expect(createReportSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an invalid reason', () => {
    expect(createReportSchema.safeParse({ ...valid, reason: 'because' }).success).toBe(false);
  });

  it('rejects an invalid targetType', () => {
    expect(createReportSchema.safeParse({ ...valid, targetType: 'message' }).success).toBe(false);
  });

  it('rejects unknown fields', () => {
    expect(createReportSchema.safeParse({ ...valid, status: 'resolved' }).success).toBe(false);
  });
});
