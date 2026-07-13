/**
 * Canonical form of a fashion tag (a StyleSense label, a job skill, a trend
 * element) for equality matching. Shared by the TalentMatch and TrendPulse
 * scoring engines: both compare against the *same* StyleSense tags, so if
 * normalization ever drifts between them the two would silently disagree about
 * whether "Linen" and "linen" are the same thing.
 */
export function normalizeTag(value: string): string {
  return value.trim().toLowerCase();
}
