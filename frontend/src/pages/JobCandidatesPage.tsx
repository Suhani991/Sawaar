import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { jobApi } from '@/api/job.api';
import { talentMatchApi } from '@/api/talentmatch.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { Spinner } from '@components/ui/Spinner';
import { CandidateCard } from '@components/talentmatch/CandidateCard';
import { getApiErrorMessage } from '@utils/apiError';
import type { Job } from '@/types/job.types';
import type { InterviewPriority, JobRecommendation } from '@/types/talentmatch.types';

type SortOption = 'score' | 'rank' | 'computedAt';

export function JobCandidatesPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const [job, setJob] = useState<Job | null>(null);
  const [candidates, setCandidates] = useState<JobRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [minScore, setMinScore] = useState('');
  const [priority, setPriority] = useState<InterviewPriority | ''>('');
  const [sort, setSort] = useState<SortOption>('score');

  async function loadCandidates(): Promise<void> {
    if (!jobId) return;
    try {
      const result = await talentMatchApi.listTopCandidates(jobId, {
        minScore: minScore ? Number(minScore) : undefined,
        interviewPriority: priority || undefined,
        sort,
      });
      setCandidates(result.items);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load candidates.'));
    }
  }

  useEffect(() => {
    if (!jobId) return;
    setIsLoading(true);
    Promise.all([jobApi.getJob(jobId), loadCandidates()])
      .then(([jobResult]) => setJob(jobResult))
      .catch((err: unknown) => setError(getApiErrorMessage(err, 'Could not load this job.')))
      .finally(() => setIsLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  useEffect(() => {
    if (!isLoading) {
      void loadCandidates();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minScore, priority, sort]);

  async function handleGenerate(force: boolean): Promise<void> {
    if (!jobId) return;
    setIsGenerating(true);
    setNotice(null);
    setError(null);
    try {
      const result = force
        ? await talentMatchApi.refreshRecommendations(jobId)
        : await talentMatchApi.generateRecommendations(jobId);
      setNotice(
        result.skipped
          ? 'Recommendations are already up to date.'
          : `Generated recommendations for ${result.generated} candidate(s).`,
      );
      await loadCandidates();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not generate recommendations.'));
    } finally {
      setIsGenerating(false);
    }
  }

  const visibleCandidates = candidates.filter((candidate) => {
    if (!search.trim()) return true;
    const query = search.trim().toLowerCase();
    return (
      candidate.designer.displayName.toLowerCase().includes(query) ||
      candidate.designer.username.toLowerCase().includes(query)
    );
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Loading job…" />
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ivory-50">
            {job?.title ?? 'Job'}
          </h1>
          <p className="mt-1 text-sm text-gold-400">
            {job?.companyName ?? 'No company'} · {job?.category}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" isLoading={isGenerating} onClick={() => handleGenerate(false)}>
            Generate Recommendations
          </Button>
          <Button isLoading={isGenerating} onClick={() => handleGenerate(true)}>
            Refresh
          </Button>
        </div>
      </div>

      {notice && <p className="mt-4 text-sm text-gold-300">{notice}</p>}
      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      <div className="glass-panel mt-6 flex flex-wrap items-end gap-3 rounded-2xl p-4">
        <div className="min-w-[10rem] flex-1">
          <Input
            label="Search candidates"
            placeholder="Name or username"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="w-32">
          <Input
            label="Min score"
            type="number"
            min={0}
            max={100}
            value={minScore}
            onChange={(event) => setMinScore(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ivory-200">Interview priority</label>
          <select
            className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
            value={priority}
            onChange={(event) => setPriority(event.target.value as InterviewPriority | '')}
          >
            <option value="">Any</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-ivory-200">Sort by</label>
          <select
            className="rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500"
            value={sort}
            onChange={(event) => setSort(event.target.value as SortOption)}
          >
            <option value="score">Score</option>
            <option value="rank">Rank</option>
            <option value="computedAt">Recently computed</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {visibleCandidates.length === 0 ? (
          <p className="text-sm text-ivory-500">
            No candidates yet. Click "Generate Recommendations" to have TalentMatch AI rank designers
            for this role.
          </p>
        ) : (
          visibleCandidates.map((candidate) => (
            <CandidateCard key={candidate.id} recommendation={candidate} />
          ))
        )}
      </div>

      {candidates.length > 0 && (
        <p className="mt-4 text-xs text-ivory-600">
          Showing {visibleCandidates.length} of {candidates.length} candidate(s).{' '}
          <Badge tone="neutral">Recommendations expire and can be refreshed anytime</Badge>
        </p>
      )}
    </section>
  );
}
