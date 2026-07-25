import type { CSSProperties } from 'react';

/**
 * A small transition-delay stagger for card grids (feed columns, portfolio
 * grids) so items settle in one after another rather than all at once.
 * Capped at 6 steps — beyond that the delay becomes perceptible lag rather
 * than a flourish, so later items just share the last step's delay.
 */
export function staggerDelay(index: number, stepMs = 40, maxSteps = 6): CSSProperties {
  const step = Math.min(index, maxSteps);
  return { animationDelay: `${step * stepMs}ms` };
}
