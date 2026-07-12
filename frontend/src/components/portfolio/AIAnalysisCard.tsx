import { useState } from 'react';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Spinner } from '@components/ui/Spinner';
import { portfolioApi } from '@/api/portfolio.api';
import { getApiErrorMessage } from '@utils/apiError';
import type { AiAnalysis } from '@/types/portfolio.types';

interface AIAnalysisCardProps {
  mediaId: string;
  analysis: AiAnalysis | null;
  isOwner: boolean;
  onRetried: (analysis: AiAnalysis) => void;
}

interface FactRowProps {
  label: string;
  value: string | null;
}

function FactRow({ label, value }: FactRowProps) {
  if (!value) {
    return null;
  }
  return (
    <div className="truncate">
      <span className="text-ivory-600">{label} </span>
      <span className="capitalize text-ivory-300">{value}</span>
    </div>
  );
}

/**
 * StyleSense AI's per-image result. Three states mirror aiStatus on the
 * media itself: no record yet / 'pending' shows a spinner, 'failed' shows
 * the error with an owner-only retry action, 'completed' shows the full
 * breakdown. Never blocks the surrounding gallery — this card is always
 * an addendum under an image, never a loading gate for it.
 */
export function AIAnalysisCard({ mediaId, analysis, isOwner, onRetried }: AIAnalysisCardProps) {
  const [isRetrying, setIsRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);

  async function handleRetry(): Promise<void> {
    setIsRetrying(true);
    setRetryError(null);
    try {
      const updated = await portfolioApi.retryAnalysis(mediaId);
      onRetried(updated);
    } catch (error) {
      setRetryError(getApiErrorMessage(error, 'Retry failed. Please try again.'));
    } finally {
      setIsRetrying(false);
    }
  }

  if (!analysis || analysis.status === 'pending') {
    return (
      <div className="glass-panel mt-2 rounded-xl p-3 text-xs text-ivory-400">
        <Spinner label="StyleSense is analyzing this image…" />
      </div>
    );
  }

  if (analysis.status === 'failed') {
    return (
      <div className="glass-panel mt-2 rounded-xl p-3 text-xs">
        <p className="text-red-400">
          AI analysis failed{analysis.errorMessage ? `: ${analysis.errorMessage}` : '.'}
        </p>
        {retryError && <p className="mt-1 text-red-400">{retryError}</p>}
        {isOwner && (
          <Button
            variant="secondary"
            className="mt-2 px-3 py-1.5 text-xs"
            isLoading={isRetrying}
            onClick={handleRetry}
          >
            Retry analysis
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="glass-panel mt-2 space-y-2 rounded-xl p-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="font-display text-sm text-gold-400">StyleSense AI</p>
        {analysis.confidenceScore !== null && (
          <Badge tone="gold">{Math.round(analysis.confidenceScore)}% confidence</Badge>
        )}
      </div>

      {analysis.summary && <p className="text-ivory-300">{analysis.summary}</p>}

      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        <FactRow label="Garment" value={analysis.garmentType} />
        <FactRow label="Style" value={analysis.style} />
        <FactRow label="Fabric" value={analysis.fabric} />
        <FactRow label="Fit" value={analysis.fit} />
        <FactRow label="Occasion" value={analysis.occasion} />
        <FactRow label="Season" value={analysis.season} />
      </div>

      {analysis.colorPalette.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span className="mr-1 text-ivory-600">Colors</span>
          {analysis.colorPalette.map((color) => (
            <Badge key={color} tone="neutral" className="capitalize">
              {color}
            </Badge>
          ))}
        </div>
      )}

      {analysis.keywords.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {analysis.keywords.map((keyword) => (
            <Badge key={keyword} tone="gold" className="capitalize">
              {keyword}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
