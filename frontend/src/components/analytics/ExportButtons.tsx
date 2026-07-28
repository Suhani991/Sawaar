import { useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@components/ui/Button';
import { Icon } from '@design-system/components';
import { getApiErrorMessage } from '@utils/apiError';
import type { ExportFormat } from '@/types/analytics.types';

interface ExportButtonsProps {
  onExport: (format: ExportFormat) => Promise<void>;
}

/** "Export Analytics as PDF and CSV" — a small, focused control, not a full report-builder UI. */
export function ExportButtons({ onExport }: ExportButtonsProps) {
  const [pending, setPending] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleExport(format: ExportFormat): Promise<void> {
    setPending(format);
    setError(null);
    try {
      await onExport(format);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Could not export the report.'));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button variant="secondary" isLoading={pending === 'csv'} onClick={() => handleExport('csv')}>
        <Icon icon={Download} size="xs" /> Export CSV
      </Button>
      <Button variant="secondary" isLoading={pending === 'pdf'} onClick={() => handleExport('pdf')}>
        <Icon icon={Download} size="xs" /> Export PDF
      </Button>
      {error && <span className="text-xs text-terracotta">{error}</span>}
    </div>
  );
}
