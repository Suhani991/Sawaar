import { describe, it, expect } from 'vitest';
import { parseTalentMatchResponse } from '@services/ai/talentmatch/response-parser';

const validPayload = {
  adjustedScore: 91,
  confidence: 88,
  summary: 'Excellent match. Strong luxury fashion portfolio.',
  reasons: ['Matches 5 of 6 required skills.', 'Recent Trend Score is high.'],
};

describe('parseTalentMatchResponse', () => {
  it('parses a well-formed response', () => {
    const result = parseTalentMatchResponse(JSON.stringify(validPayload));
    expect(result.adjustedScore).toBe(91);
    expect(result.reasons).toHaveLength(2);
  });

  it('throws on invalid JSON', () => {
    expect(() => parseTalentMatchResponse('not json')).toThrow(
      'TalentMatch AI response was not valid JSON',
    );
  });

  it('throws when a required field is missing', () => {
    const { summary: _summary, ...incomplete } = validPayload;
    expect(() => parseTalentMatchResponse(JSON.stringify(incomplete))).toThrow(
      /schema validation/,
    );
  });

  it('throws when reasons is empty', () => {
    expect(() =>
      parseTalentMatchResponse(JSON.stringify({ ...validPayload, reasons: [] })),
    ).toThrow(/schema validation/);
  });

  it('throws when adjustedScore is out of range', () => {
    expect(() =>
      parseTalentMatchResponse(JSON.stringify({ ...validPayload, adjustedScore: 150 })),
    ).toThrow(/schema validation/);
  });
});
