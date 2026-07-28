import { Badge } from '@components/ui/Badge';
import { TrendBars } from '@components/trend/TrendBars';
import type {
  CareerRoadmapPayload,
  InterviewPrepPayload,
  MentorRecommendation as Recommendation,
  PortfolioReviewPayload,
  PortfolioTipsPayload,
  ProjectDescriptionPayload,
  ResumeEnhancementPayload,
} from '@/types/mentor.types';

interface Props {
  recommendation: Recommendation;
}

/**
 * Renders whichever structured artifact Style Mentor returned. The `task`
 * discriminant selects the renderer; each payload was Zod-validated server-side, so
 * the cast at each branch is checked at the trust boundary, not here.
 */
export function MentorRecommendationView({ recommendation }: Props) {
  switch (recommendation.task) {
    case 'portfolio_review':
      return <PortfolioReview payload={recommendation.payload as unknown as PortfolioReviewPayload} />;
    case 'career_roadmap':
      return <CareerRoadmap payload={recommendation.payload as unknown as CareerRoadmapPayload} />;
    case 'interview_prep':
      return <InterviewPrep payload={recommendation.payload as unknown as InterviewPrepPayload} />;
    case 'resume_enhancement':
      return <ResumeEnhancement payload={recommendation.payload as unknown as ResumeEnhancementPayload} />;
    case 'portfolio_tips':
      return <PortfolioTips payload={recommendation.payload as unknown as PortfolioTipsPayload} />;
    case 'project_description':
      return (
        <ProjectDescription payload={recommendation.payload as unknown as ProjectDescriptionPayload} />
      );
    default:
      return null;
  }
}

function Section({ title, items, tone = 'neutral' }: { title: string; items: string[]; tone?: 'gold' | 'neutral' }) {
  if (items.length === 0) {
    return null;
  }
  return (
    <section>
      <h3 className="font-display text-sm text-clay">{title}</h3>
      <ul className="mt-2 flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-xs text-charcoal">
            <span aria-hidden="true" className={tone === 'gold' ? 'text-clay' : 'text-stone'}>
              •
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function PortfolioReview({ payload }: { payload: PortfolioReviewPayload }) {
  const scores = [
    { label: 'Professionalism', value: payload.scores.professionalism },
    { label: 'Presentation', value: payload.scores.presentation },
    { label: 'Creativity', value: payload.scores.creativity },
    { label: 'Technical', value: payload.scores.technical },
  ];

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-charcoal">{payload.summary}</p>

      {/* Four 0-100 quality scores — a magnitude comparison, so single-hue bars with
          the value at the tip (reusing the generic bar component). */}
      <TrendBars title="Scores" data={scores} max={100} suffix="" />

      <div className="grid gap-6 sm:grid-cols-3">
        <Section title="Strengths" items={payload.strengths} tone="gold" />
        <Section title="Weaknesses" items={payload.weaknesses} />
        <Section title="Suggestions" items={payload.suggestions} tone="gold" />
      </div>
    </div>
  );
}

/**
 * The roadmap as a vertical timeline — phases are inherently ordered and
 * time-anchored, so a timeline reads more truthfully than a list of cards.
 */
function CareerRoadmap({ payload }: { payload: CareerRoadmapPayload }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-charcoal">{payload.summary}</p>

      <section>
        <h3 className="font-display text-sm text-clay">Skills to build</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {payload.recommendedSkills.map((skill, i) => (
            <Badge key={`${skill}-${i}`} tone="gold">
              {skill}
            </Badge>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-display text-sm text-clay">Roadmap</h3>
        <ol className="mt-3 border-l border-beige pl-5">
          {payload.phases.map((phase) => (
            <li key={phase.title} className="relative pb-6 last:pb-0">
              <span
                aria-hidden="true"
                className="absolute -left-[1.55rem] top-1.5 h-2.5 w-2.5 rounded-full bg-charcoal ring-2 ring-ivory"
              />
              <div className="flex flex-wrap items-baseline gap-2">
                <p className="font-medium text-charcoal">{phase.title}</p>
                <Badge tone="neutral">{phase.timeframe}</Badge>
              </div>
              <p className="mt-1 text-xs text-stone">{phase.focus}</p>

              {phase.courses.length > 0 && (
                <p className="mt-2 text-xs text-stone">
                  <span className="text-stone">Courses: </span>
                  {phase.courses.join(' · ')}
                </p>
              )}
              {phase.projectIdeas.length > 0 && (
                <p className="mt-1 text-xs text-stone">
                  <span className="text-stone">Project ideas: </span>
                  {phase.projectIdeas.join(' · ')}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h3 className="font-display text-sm text-clay">Career progression</h3>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {payload.progression.map((role, index) => (
            <span key={role} className="flex items-center gap-1.5">
              {index > 0 && (
                <span aria-hidden="true" className="text-stone">
                  →
                </span>
              )}
              <Badge tone="neutral">{role}</Badge>
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

function InterviewPrep({ payload }: { payload: InterviewPrepPayload }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-charcoal">{payload.summary}</p>

      <section>
        <h3 className="font-display text-sm text-clay">Likely questions</h3>
        <div className="mt-3 flex flex-col gap-3">
          {payload.questions.map((item) => (
            <details key={item.question} className="surface rounded-xl p-3">
              <summary className="cursor-pointer text-sm text-charcoal">{item.question}</summary>
              <p className="mt-2 whitespace-pre-line text-xs text-stone">{item.sampleAnswer}</p>
            </details>
          ))}
        </div>
      </section>

      <Section title="Presentation tips" items={payload.presentationTips} tone="gold" />
    </div>
  );
}

function ResumeEnhancement({ payload }: { payload: ResumeEnhancementPayload }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-charcoal">{payload.summary}</p>
      <Section title="Stronger resume points" items={payload.resumePoints} tone="gold" />
      <Section title="Resume-ready project lines" items={payload.projectDescriptions} />

      <section>
        <h3 className="font-display text-sm text-clay">Skills, re-ordered by market value</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {payload.skillOrder.map((skill, index) => (
            <Badge key={`${skill}-${index}`} tone={index < 3 ? 'gold' : 'neutral'}>
              {skill}
            </Badge>
          ))}
        </div>
      </section>

      <section>
        <h3 className="font-display text-sm text-clay">ATS keywords</h3>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {payload.atsKeywords.map((keyword) => (
            <Badge key={keyword} tone="neutral">
              {keyword}
            </Badge>
          ))}
        </div>
      </section>
    </div>
  );
}

const PRIORITY_TONE = { high: 'gold', medium: 'neutral', low: 'neutral' } as const;

function PortfolioTips({ payload }: { payload: PortfolioTipsPayload }) {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-charcoal">{payload.summary}</p>

      <div className="grid gap-3 sm:grid-cols-2">
        {payload.tips.map((tip) => (
          <div key={tip.title} className="surface rounded-xl p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-charcoal">{tip.title}</p>
              <Badge tone={PRIORITY_TONE[tip.priority]} className="shrink-0 capitalize">
                {tip.priority}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-stone">{tip.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectDescription({ payload }: { payload: ProjectDescriptionPayload }) {
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h3 className="font-display text-sm text-clay">Portfolio description</h3>
        <p className="mt-2 whitespace-pre-line text-sm text-charcoal">{payload.description}</p>
      </section>

      <section>
        <h3 className="font-display text-sm text-clay">Storytelling</h3>
        <p className="mt-2 whitespace-pre-line text-sm text-stone">{payload.storytelling}</p>
      </section>

      <section>
        <h3 className="font-display text-sm text-clay">SEO summary</h3>
        <p className="mt-2 text-xs text-stone">{payload.seoSummary}</p>
      </section>

      <div className="grid gap-6 sm:grid-cols-2">
        <section>
          <h3 className="font-display text-sm text-clay">Keywords</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {payload.keywords.map((keyword) => (
              <Badge key={keyword} tone="neutral">
                {keyword}
              </Badge>
            ))}
          </div>
        </section>
        <section>
          <h3 className="font-display text-sm text-clay">Hashtags</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {payload.hashtags.map((hashtag) => (
              <Badge key={hashtag} tone="gold">
                {hashtag}
              </Badge>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
