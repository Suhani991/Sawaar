/**
 * Sprint 16 (Admin Panel) — shared additive field across Post, Comment,
 * PortfolioProject, and Collaboration. Default `'visible'`; existing rows
 * predating this migration simply lack the field, so every public-read
 * filter uses a *negated* match (`$nin: ['hidden', 'removed']`) rather than
 * an exact `'visible'` match — otherwise every pre-existing document would
 * vanish from public listings the moment this shipped. 'hidden' vs 'removed'
 * is purely a moderation-queue distinction (soft, reversible vs a final
 * decision) — both are excluded from public reads identically; only an
 * entity's own owner or an admin can still see it via a direct id lookup.
 */
export type ModerationStatus = 'visible' | 'hidden' | 'removed';

export const MODERATION_STATUS_VALUES: ModerationStatus[] = ['visible', 'hidden', 'removed'];

/** The negated public-read filter every module's public-listing query applies. */
export const PUBLIC_MODERATION_FILTER = { moderationStatus: { $nin: ['hidden', 'removed'] } } as const;
