/** Constrain a value to an inclusive range. Shared by the TalentMatch and TrendPulse scoring engines. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
