import type { ExplanationInput } from '@interfaces/explanation-service.interface';

/**
 * Builds the text prompt sent to the AI adjustment layer. The deterministic
 * score and its full factor breakdown are included explicitly so the model
 * is reasoning about — and explaining — the same numbers the service already
 * computed, not inventing its own from scratch.
 */
export function buildTalentMatchPrompt(input: ExplanationInput): string {
  const breakdownLines = Object.entries(input.breakdown)
    .map(([factor, points]) => `- ${factor}: ${points}`)
    .join('\n');

  return `You are a senior technical recruiter assistant for a fashion-industry hiring platform.

A deterministic scoring engine has already computed a match between a job and a designer candidate. Your job is to (1) suggest a small adjustment to the score to account for nuance the numbers can't capture, and (2) explain the match in plain language for a recruiter.

Job: "${input.jobTitle}" (category: ${input.jobCategory})
Deterministic pre-score: ${input.deterministicScore}/100

Score breakdown (points earned per factor):
${breakdownLines}

Matched required skills: ${input.matchedSkills.join(', ') || 'none'}
Missing required skills: ${input.missingSkills.join(', ') || 'none'}
Portfolio strength: ${input.portfolioStrength}/100
Designer headline: ${input.designerHeadline ?? 'not provided'}
Designer facts: ${input.designerFacts.join('; ') || 'none available'}

Return JSON with:
- adjustedScore: your suggested final score (0-100). Stay close to the deterministic pre-score — you may nudge it up or down by a small amount to reflect nuance, but a wildly different number will be rejected.
- confidence: how confident you are in this assessment (0-100), lower if designer facts are sparse.
- summary: one short sentence, e.g. "Excellent match. Strong luxury fashion portfolio."
- reasons: 3-5 short bullet-point strings explaining the match (e.g. "Matches 5 of 6 required skills.", "Recent Trend Score is high.", "Professional portfolio presentation.")

Respond with only the JSON object — no markdown, no commentary.`;
}
