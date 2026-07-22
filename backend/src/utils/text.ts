/** Escapes regex metacharacters in free user input before building a `RegExp` from it (e.g. a substring-match search filter) — without this, a query like "C++" or "(bridal)" would throw or silently match everything. */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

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

export function normalizeTagSet(values: string[]): Set<string> {
  const set = new Set<string>();
  for (const value of values) {
    const key = normalizeTag(value);
    if (key) {
      set.add(key);
    }
  }
  return set;
}

export interface TagOverlapResult {
  matched: string[];
  missing: string[];
  /** 1.0 when `requirement` is empty (no requirement = full credit, not a penalty). */
  ratio: number;
}

/**
 * Shared by TalentMatch's job-vs-designer scorer and Collaboration's
 * designer-vs-designer scorer — both need "how much of this required-tag
 * list does that pool cover", just against different pools.
 */
export function computeTagOverlap(requirement: string[], pool: Set<string>): TagOverlapResult {
  const seen = new Set<string>();
  const matched: string[] = [];
  const missing: string[] = [];

  for (const item of requirement) {
    const key = normalizeTag(item);
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    if (pool.has(key)) {
      matched.push(item);
    } else {
      missing.push(item);
    }
  }

  const total = matched.length + missing.length;
  const ratio = total === 0 ? 1 : matched.length / total;
  return { matched, missing, ratio };
}
