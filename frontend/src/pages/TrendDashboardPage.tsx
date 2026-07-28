import { useEffect, useState } from 'react';
import { trendApi } from '@/api/trend.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Skeleton } from '@design-system/components';
import { TrendScoreMeter } from '@components/trend/TrendScoreMeter';
import { TrendBars } from '@components/trend/TrendBars';
import { TrendTimeline } from '@components/trend/TrendTimeline';
import { TrendDimensionCards, TrendInsightLists } from '@components/trend/TrendInsightLists';
import { TREND_FACTOR_LABELS, TREND_FACTOR_WEIGHTS, type TrendFactorKey } from '@sawaar/shared';
import { getApiErrorMessage } from '@utils/apiError';
import type { DistributionSlice, TrendHistoryPoint, TrendReport } from '@/types/trend.types';

/** TrendBars is a generic magnitude chart, so distributions map onto its {label, value} shape here. */
function toBarData(slices: DistributionSlice[]) {
  return slices.map((slice) => ({ label: slice.label, value: slice.percentage }));
}

export function TrendDashboardPage() {
  const [report, setReport] = useState<TrendReport | null>(null);
  const [history, setHistory] = useState<TrendHistoryPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([trendApi.getReport(), trendApi.getHistory()])
      .then(([reportResult, historyResult]) => {
        setReport(reportResult);
        setHistory(historyResult);
      })
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load your trend report.')))
      .finally(() => setIsLoading(false));
  }, []);

  async function handleAnalyze(force: boolean): Promise<void> {
    setIsAnalyzing(true);
    setError(null);
    setNotice(null);
    try {
      const result = force ? await trendApi.refreshAnalysis() : await trendApi.analyzePortfolio();
      setReport(result.report);
      setHistory(await trendApi.getHistory());
      setNotice(
        result.skipped
          ? 'Your trend report is already up to date.'
          : 'Portfolio analyzed against the current trend cycle.',
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not analyze your portfolio.'));
    } finally {
      setIsAnalyzing(false);
    }
  }

  if (isLoading) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-6">
          <Skeleton className="h-40 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </section>
    );
  }

  // Labels and per-factor maxima come from @sawaar/shared — the same constants the
  // backend engine scores against, so the bars can never drift from the model.
  const breakdownData = report
    ? Object.entries(report.breakdown).map(([key, value]) => ({
        label: TREND_FACTOR_LABELS[key as TrendFactorKey] ?? key,
        value,
        max: TREND_FACTOR_WEIGHTS[key as TrendFactorKey] ?? 100,
      }))
    : [];

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-eyebrow">AI Insights</p>
          <h1 className="font-display text-3xl text-charcoal">TrendPulse AI</h1>
          <p className="mt-1 max-w-xl text-sm text-stone">
            How closely your portfolio tracks the current fashion cycle. This measures trend
            alignment — not the quality or originality of your work.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" isLoading={isAnalyzing} onClick={() => handleAnalyze(false)}>
            Analyze Portfolio
          </Button>
          <Button isLoading={isAnalyzing} onClick={() => handleAnalyze(true)}>
            Refresh
          </Button>
        </div>
      </div>

      {notice && <p className="mt-4 text-sm text-clay">{notice}</p>}
      {error && <p className="mt-4 text-sm text-terracotta">{error}</p>}

      {!report ? (
        <Card className="mt-8 text-center">
          <p className="text-sm text-charcoal">
            You haven&apos;t run a trend analysis yet.
          </p>
          <p className="mx-auto mt-2 max-w-md text-xs text-stone">
            TrendPulse reads the StyleSense tags on your portfolio images, so upload and analyze
            some images first, then run an analysis here.
          </p>
          <Button className="mt-4" isLoading={isAnalyzing} onClick={() => handleAnalyze(false)}>
            Analyze my portfolio
          </Button>
        </Card>
      ) : (
        <div className="mt-8 flex flex-col gap-6">
          <Card className="flex flex-col items-center gap-8 sm:flex-row sm:items-start">
            <TrendScoreMeter
              score={report.overallScore}
              confidence={report.confidence}
              band={report.band}
            />

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="gold">{report.datasetSeason}</Badge>
                <Badge tone="neutral">Trend set {report.datasetVersion}</Badge>
                <Badge tone="neutral">{report.projectsAnalyzed} project(s)</Badge>
              </div>

              <p className="mt-4 text-charcoal">{report.summary}</p>

              <p className="mt-3 text-xs text-stone">
                Deterministic base score {report.deterministicScore}/100, refined by AI within a
                bounded range — so this number is always explainable.
              </p>
            </div>
          </Card>

          <Card>
            <TrendInsightLists
              strengths={report.strengths}
              weaknesses={report.weaknesses}
              recommendations={report.recommendations}
            />
          </Card>

          <TrendDimensionCards dimensions={report.dimensionAnalyses} />

          <Card>
            <h2 className="font-display text-lg text-clay">Trend Timeline</h2>
            <p className="mb-4 mt-1 text-xs text-stone">
              Your trend score across every analysis you&apos;ve run.
            </p>
            <TrendTimeline history={history} />
          </Card>

          <Card>
            <h2 className="mb-4 font-display text-lg text-clay">Score Breakdown</h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <TrendBars title="" data={breakdownData} suffix="" />
              <p className="text-xs text-stone">
                Each factor contributes a capped number of points, summing to 100. Style and color
                carry the most weight; diversity and consistency are deliberately small refinements
                rather than dominant signals. Bars are shown against each factor&apos;s own maximum.
              </p>
            </div>
          </Card>

          <Card>
            <h2 className="mb-6 font-display text-lg text-clay">Portfolio Composition</h2>
            <div className="grid gap-8 sm:grid-cols-2">
              <TrendBars title="Color distribution" data={toBarData(report.colorDistribution)} />
              <TrendBars title="Fashion category" data={toBarData(report.categoryDistribution)} />
              <TrendBars title="Fabric usage" data={toBarData(report.fabricDistribution)} />
              <TrendBars title="Season distribution" data={toBarData(report.seasonDistribution)} />
            </div>
          </Card>
        </div>
      )}
    </section>
  );
}
