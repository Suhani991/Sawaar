import type { IExperienceEntry } from '@models/profile.model';

/**
 * A designer's total years of experience, used by TalentMatch's
 * experience-level factor. Deliberately computed as the career span
 * (earliest role's start to the latest role's end, or now if still
 * ongoing) rather than summing each entry's duration — summing would
 * double-count concurrent/overlapping roles, which are common (freelance
 * alongside a full-time role).
 */
export function computeExperienceYears(entries: IExperienceEntry[]): number {
  if (entries.length === 0) {
    return 0;
  }

  const now = Date.now();
  const starts = entries.map((entry) => new Date(entry.from).getTime());
  const ends = entries.map((entry) => (entry.to ? new Date(entry.to).getTime() : now));

  const earliestStart = Math.min(...starts);
  const latestEnd = Math.max(...ends);

  const years = (latestEnd - earliestStart) / (1000 * 60 * 60 * 24 * 365.25);
  return Math.max(0, Math.round(years * 10) / 10);
}
