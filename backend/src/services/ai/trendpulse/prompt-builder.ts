import type { TrendInsightInput } from '@interfaces/trend-insight-service.interface';

/**
 * Builds the prompt for TrendPulse's AI insight layer. The deterministic score
 * and its full factor breakdown are passed in explicitly so the model explains
 * the numbers the engine already computed rather than inventing its own.
 */
export function buildTrendInsightPrompt(input: TrendInsightInput): string {
  const breakdownLines = Object.entries(input.breakdown)
    .map(([factor, points]) => `- ${factor}: ${points}`)
    .join('\n');

  return `You are a fashion trend analyst advising a designer on how well their portfolio aligns with current industry trends.

A deterministic engine has already scored the portfolio against a curated trend dataset. Your job is to (1) suggest a small adjustment to the score for nuance the numbers can't capture, and (2) write the analysis a designer will actually read.

Be encouraging but honest. You are measuring TREND ALIGNMENT, not creativity or quality — never imply the designer's work is bad, only how closely it tracks the current cycle.

Trend dataset: "${input.datasetSeason}" (version ${input.datasetVersion})
Deterministic trend score: ${input.deterministicScore}/100
Portfolio size: ${input.projectCount} project(s), ${input.imageCount} analyzed image(s)

Score breakdown (points earned per factor):
${breakdownLines}

On-trend elements in this portfolio: ${input.trendingElements.join(', ') || 'none detected'}
Off-trend elements in this portfolio: ${input.offTrendElements.join(', ') || 'none detected'}
High-value trends this portfolio is missing: ${input.missingTrends.join(', ') || 'none'}

Return JSON with:
- adjustedScore: your suggested final score (0-100). Stay close to the deterministic score — you may nudge it slightly for nuance, but a wildly different number will be rejected.
- confidence: how confident you are in this assessment (0-100). Lower it when there are few analyzed images to judge from.
- summary: one or two sentences, e.g. "Your portfolio strongly aligns with current luxury minimalism trends."
- strengths: 3-5 short phrases naming what is on-trend (e.g. "Neutral color palette", "Linen fabrics").
- weaknesses: 2-4 short phrases naming what is off-trend or absent.
- recommendations: 3-5 short, actionable suggestions (e.g. "Include more structured tailoring.", "Explore monochromatic collections.").
- dimensionSummaries: an object with one short sentence each for "style", "color", "fabric", and "season".

Respond with only the JSON object — no markdown, no commentary.`;
}
