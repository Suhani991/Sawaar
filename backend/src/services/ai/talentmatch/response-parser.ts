import {
  talentMatchExplanationSchema,
  type TalentMatchExplanationResult,
} from '@services/ai/talentmatch/response-schema';

export function parseTalentMatchResponse(rawText: string): TalentMatchExplanationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('TalentMatch AI response was not valid JSON');
  }

  const result = talentMatchExplanationSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`TalentMatch AI response failed schema validation: ${result.error.message}`);
  }
  return result.data;
}
