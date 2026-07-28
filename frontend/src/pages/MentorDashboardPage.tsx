import { useEffect, useState } from 'react';
import { mentorApi } from '@/api/mentor.api';
import { portfolioApi } from '@/api/portfolio.api';
import { Badge } from '@components/ui/Badge';
import { Button } from '@components/ui/Button';
import { Card } from '@components/ui/Card';
import { Select } from '@components/ui/Select';
import { Spinner } from '@components/ui/Spinner';
import { MentorChat } from '@components/mentor/MentorChat';
import { MentorRecommendationView } from '@components/mentor/MentorRecommendation';
import { getApiErrorMessage } from '@utils/apiError';
import type { MentorRecommendation, MentorTask } from '@/types/mentor.types';
import type { PortfolioProject } from '@/types/portfolio.types';

interface FeatureDef {
  task: MentorTask;
  label: string;
  blurb: string;
  needsProject?: boolean;
}

const FEATURES: FeatureDef[] = [
  {
    task: 'portfolio_review',
    label: 'Portfolio Review',
    blurb: 'Honest strengths, weaknesses and four quality scores.',
  },
  {
    task: 'portfolio_tips',
    label: 'Improvement Tips',
    blurb: 'Concrete, craft-level fixes — lighting, process shots, thumbnails.',
  },
  {
    task: 'project_description',
    label: 'Project Description',
    blurb: 'Professional copy, storytelling, keywords and hashtags.',
    needsProject: true,
  },
  {
    task: 'career_roadmap',
    label: 'Career Roadmap',
    blurb: 'Skills, phases, courses and a realistic progression.',
  },
  {
    task: 'interview_prep',
    label: 'Interview Prep',
    blurb: 'Likely questions, sample answers, presentation tips.',
  },
  {
    task: 'resume_enhancement',
    label: 'Resume Boost',
    blurb: 'Stronger bullets, skill ordering, ATS keywords.',
  },
];

export function MentorDashboardPage() {
  const [activeTask, setActiveTask] = useState<MentorTask>('portfolio_review');
  const [projects, setProjects] = useState<PortfolioProject[]>([]);
  const [projectId, setProjectId] = useState('');
  const [result, setResult] = useState<MentorRecommendation | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);

  useEffect(() => {
    portfolioApi
      .listMyProjects()
      .then((page) => {
        setProjects(page.items);
        if (page.items.length > 0) {
          setProjectId(page.items[0].id);
        }
      })
      .catch(() => {
        /* the mentor still works without the project picker */
      });
  }, []);

  const active = FEATURES.find((feature) => feature.task === activeTask) ?? FEATURES[0];

  async function handleRun(force: boolean): Promise<void> {
    setIsRunning(true);
    setError(null);
    try {
      const recommendation = await mentorApi.runTask(activeTask, {
        projectId: active.needsProject ? projectId : undefined,
        force,
      });
      setResult(recommendation);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Style Mentor could not answer right now.'));
    } finally {
      setIsRunning(false);
    }
  }

  function selectFeature(task: MentorTask): void {
    setActiveTask(task);
    setResult(null);
    setError(null);
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <p className="text-eyebrow">AI Insights</p>
        <h1 className="font-display text-3xl text-charcoal">Style Mentor AI</h1>
        <p className="mt-1 max-w-2xl text-sm text-stone">
          A mentor that already knows your work. Every answer is grounded in your real portfolio,
          your StyleSense tags and your TrendPulse score — not generic advice.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_22rem]">
        {/* Features */}
        <div className="flex flex-col gap-6">
          <Card>
            <div className="grid gap-2 sm:grid-cols-3">
              {FEATURES.map((feature) => {
                const isActive = feature.task === activeTask;
                return (
                  <button
                    key={feature.task}
                    type="button"
                    onClick={() => selectFeature(feature.task)}
                    aria-pressed={isActive}
                    className={
                      isActive
                        ? 'rounded-xl border border-clay/50 bg-rose-400/10 p-3 text-left'
                        : 'rounded-xl border border-beige p-3 text-left transition-colors hover:border-clay/40'
                    }
                  >
                    <p className={isActive ? 'text-sm font-medium text-clay' : 'text-sm text-charcoal'}>
                      {feature.label}
                    </p>
                    <p className="mt-1 text-xs text-stone">{feature.blurb}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-end gap-3">
              {active.needsProject && (
                <div className="min-w-[14rem] flex-1">
                  <Select
                    label="Project"
                    name="projectId"
                    value={projectId}
                    onChange={(event) => setProjectId(event.target.value)}
                  >
                    {projects.length === 0 ? (
                      <option value="">No projects yet</option>
                    ) : (
                      projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.title}
                        </option>
                      ))
                    )}
                  </Select>
                </div>
              )}

              <Button
                isLoading={isRunning}
                disabled={active.needsProject && !projectId}
                onClick={() => handleRun(false)}
              >
                Ask Style Mentor
              </Button>

              {result && (
                <Button variant="secondary" isLoading={isRunning} onClick={() => handleRun(true)}>
                  Regenerate
                </Button>
              )}
            </div>

            {error && <p className="mt-4 text-sm text-terracotta">{error}</p>}
          </Card>

          {isRunning && !result && (
            <Card>
              <Spinner label="Style Mentor is reviewing your portfolio…" />
            </Card>
          )}

          {result && (
            <Card>
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg text-clay">{active.label}</h2>
                {result.cached && (
                  <Badge tone="neutral">
                    Cached — nothing changed since this was generated
                  </Badge>
                )}
              </div>
              <MentorRecommendationView recommendation={result} />
            </Card>
          )}
        </div>

        {/* Conversation */}
        <Card className="h-fit">
          <h2 className="font-display text-lg text-clay">Ask anything</h2>
          <p className="mb-4 mt-1 text-xs text-stone">
            A conversation grounded in your portfolio.
          </p>
          <MentorChat conversationId={conversationId} onConversationStarted={setConversationId} />
        </Card>
      </div>
    </section>
  );
}
