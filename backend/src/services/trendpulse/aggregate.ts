import type { DimensionSignal, PortfolioSignals } from '@services/trendpulse/scoring';
import { normalizeTag } from '@utils/text';

/**
 * The slice of a StyleSense AIImageAnalysis record TrendPulse actually reads.
 * Declared structurally (not as the Mongoose document type) so the aggregator
 * stays a pure, trivially-testable function with no model dependency.
 */
export interface AnalysisSignalSource {
  projectId: string;
  style: string | null;
  garmentType: string | null;
  fabric: string | null;
  pattern: string | null;
  occasion: string | null;
  season: string | null;
  fashionCategory: string | null;
  colorPalette: string[];
}

class SignalCounter {
  private readonly counts = new Map<string, { label: string; count: number }>();

  add(value: string | null | undefined): void {
    if (!value) {
      return;
    }
    const label = value.trim();
    if (!label) {
      return;
    }
    // Must be the SAME normalization the scoring engine matches with, or the
    // aggregator would bucket a tag under a key the scorer never looks up.
    const key = normalizeTag(label);
    const existing = this.counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      this.counts.set(key, { label, count: 1 });
    }
  }

  addAll(values: string[] | undefined): void {
    for (const value of values ?? []) {
      this.add(value);
    }
  }

  toSignals(): DimensionSignal[] {
    return [...this.counts.values()].sort((a, b) => b.count - a.count);
  }
}

/**
 * Rolls a designer's completed StyleSense analyses up into the prevalence-
 * counted signals the scoring engine consumes. One analysis == one image, so
 * a count is literally "how many of this designer's images carry this element".
 */
export function aggregatePortfolioSignals(
  analyses: AnalysisSignalSource[],
  projectCount: number,
): PortfolioSignals {
  const styles = new SignalCounter();
  const colors = new SignalCounter();
  const garmentTypes = new SignalCounter();
  const fabrics = new SignalCounter();
  const patterns = new SignalCounter();
  const occasions = new SignalCounter();
  const seasons = new SignalCounter();
  const categories = new SignalCounter();

  for (const analysis of analyses) {
    styles.add(analysis.style);
    garmentTypes.add(analysis.garmentType);
    fabrics.add(analysis.fabric);
    patterns.add(analysis.pattern);
    occasions.add(analysis.occasion);
    seasons.add(analysis.season);
    categories.add(analysis.fashionCategory);
    colors.addAll(analysis.colorPalette);
  }

  return {
    styles: styles.toSignals(),
    colors: colors.toSignals(),
    garmentTypes: garmentTypes.toSignals(),
    fabrics: fabrics.toSignals(),
    patterns: patterns.toSignals(),
    occasions: occasions.toSignals(),
    seasons: seasons.toSignals(),
    categories: categories.toSignals(),
    totalImages: analyses.length,
    projectCount,
  };
}

/** Groups analyses by their owning project — used to write each project's own trend snapshot. */
export function groupByProject(
  analyses: AnalysisSignalSource[],
): Map<string, AnalysisSignalSource[]> {
  const grouped = new Map<string, AnalysisSignalSource[]>();
  for (const analysis of analyses) {
    const existing = grouped.get(analysis.projectId);
    if (existing) {
      existing.push(analysis);
    } else {
      grouped.set(analysis.projectId, [analysis]);
    }
  }
  return grouped;
}
