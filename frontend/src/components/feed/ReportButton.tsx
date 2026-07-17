import { useState } from 'react';
import { Button } from '@components/ui/Button';
import { Select } from '@components/ui/Select';
import { reportApi, type ReportReason, type ReportTargetType } from '@/api/report.api';
import { getApiErrorMessage } from '@utils/apiError';

const REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'inappropriate_content', label: 'Inappropriate content' },
  { value: 'fake_profile', label: 'Fake profile' },
  { value: 'other', label: 'Other' },
];

interface ReportButtonProps {
  targetType: ReportTargetType;
  targetId: string;
}

export function ReportButton({ targetType, targetId }: ReportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('spam');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(): Promise<void> {
    setStatus('submitting');
    setError(null);
    try {
      await reportApi.createReport({ targetType, targetId, reason });
      setStatus('done');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not submit the report.'));
      setStatus('error');
    }
  }

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="rounded-full px-2 py-1 text-xs text-ivory-500 hover:text-red-400"
      >
        Report
      </button>
    );
  }

  if (status === 'done') {
    return <p className="text-xs text-ivory-500">Report submitted.</p>;
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        aria-label="Report reason"
        value={reason}
        onChange={(event) => setReason(event.target.value as ReportReason)}
        className="!py-1 text-xs"
      >
        {REASONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
      <Button variant="danger" onClick={handleSubmit} isLoading={status === 'submitting'} className="!px-3 !py-1 text-xs">
        Submit
      </Button>
      <button type="button" onClick={() => setIsOpen(false)} className="text-xs text-ivory-500">
        Cancel
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}
