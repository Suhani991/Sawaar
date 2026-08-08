import { Sparkles, LineChart, MessageSquare, Wand2 } from 'lucide-react';
import { InsightCard, JobCard, LeafSketch, PortfolioCard, Reveal, Tag } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';
import { LandingStoryRow } from './LandingStoryRow';
import type { PortfolioProject } from '@/types/portfolio.types';

const MOOD_TAGS = [
  'Minimalist tailoring',
  'Sustainable textiles',
  'Streetwear',
  'Draping technique',
  'Bridal couture',
  'Color theory',
  'Upcycled denim',
  'Ready-to-wear',
];

const SECONDARY_FEATURES = [
  {
    icon: Wand2,
    title: 'Smart Recommendations',
    description: 'TalentMatch and collaboration suggestions surface the people worth reaching out to first.',
  },
  {
    icon: LineChart,
    title: 'Analytics',
    description: 'Portfolio views, recruiter visits, and engagement trends — the numbers behind the craft.',
  },
  {
    icon: MessageSquare,
    title: 'Messaging',
    description: 'Real-time conversations with typing indicators and read receipts, built for collaboration.',
  },
];

interface LandingFeaturesProps {
  portfolios: PortfolioProject[];
}

export function LandingFeatures({ portfolios }: LandingFeaturesProps) {
  const gridPortfolios = portfolios.slice(0, 3);

  return (
    <section id="platform" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:px-8">
      <Reveal as="div" className="mx-auto max-w-2xl text-center">
        <p className="text-eyebrow text-clay">The platform</p>
        <h2 className="mt-3 font-display text-4xl text-charcoal sm:text-5xl">
          Everything a fashion career needs, considered.
        </h2>
      </Reveal>

      <div className="mt-16 flex flex-col gap-24">
        <LandingStoryRow
          eyebrow="AI Portfolio Assistant"
          title="Feedback that actually understands fabric and silhouette."
          description="StyleSense reads every upload for garment type, palette, and technique; TrendPulse scores it against the current fashion cycle. No generic image-tagging model — feedback built for the vocabulary of design."
          bullets={[
            'Automatic tagging by category, fabric, and silhouette',
            'A trend-alignment score you can track over time',
            'Style Mentor: a portfolio-grounded AI chat for critique',
          ]}
          ctaLabel="Join to try StyleSense"
          ctaHref={ROUTES.REGISTER}
          visual={
            <InsightCard
              icon={Sparkles}
              title="AI Style Insight"
              score={87}
              scoreLabel="Trend alignment"
              descriptors={['Minimal', 'Structured', 'Modern']}
              strengths={['Silhouette', 'Color harmony', 'Fabric choice']}
            />
          }
        />

        <LandingStoryRow
          reverse
          eyebrow="Portfolio Builder"
          title="A portfolio that reads like an exhibition, not a folder."
          description="Every project gets its own case study — process notes, materials, and media — presented in the same quiet, editorial layout as the rest of the platform. These are real designers' real work, live on SAWAAR today."
          ctaLabel="See what's trending"
          ctaHref={ROUTES.REGISTER}
          visual={
            gridPortfolios.length > 0 ? (
              <div className="grid grid-cols-2 gap-4">
                {gridPortfolios.map((project, i) => (
                  <PortfolioCard
                    key={project.id}
                    href={ROUTES.PORTFOLIO_DETAIL(project.id)}
                    imageUrl={project.thumbnailUrl}
                    title={project.title}
                    category={project.category}
                    className={i === 0 ? 'col-span-2' : undefined}
                  />
                ))}
              </div>
            ) : (
              <div className="surface flex aspect-[4/3] items-center justify-center rounded-2xl text-sm text-stone">
                New portfolios appear here as designers publish.
              </div>
            )
          }
        />

        <LandingStoryRow
          eyebrow="Fashion Community"
          title="A feed for craft, not for scrolling."
          description="Posts, comments, and follows — the same social primitives as anywhere else, scoped to one subject. Every conversation on SAWAAR is about fashion, from pattern-making questions to finished-look reveals."
          ctaLabel="Join the community"
          ctaHref={ROUTES.REGISTER}
          visual={
            <div className="surface relative overflow-hidden rounded-2xl p-8">
              <LeafSketch size={72} className="pointer-events-none absolute -bottom-4 -right-4 text-olive-500/[0.10]" />
              <p className="text-eyebrow">What people are posting about</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {MOOD_TAGS.map((tag) => (
                  <Tag key={tag}>{tag}</Tag>
                ))}
              </div>
            </div>
          }
        />

        <LandingStoryRow
          reverse
          eyebrow="Recruiter Platform & Job Marketplace"
          title="Hiring, without the noise of a generic job board."
          description="Recruiters post roles, review an applicant pipeline, and get TalentMatch-ranked candidates by portfolio strength — not keyword-matched resumes. Designers apply to work that's actually in their discipline."
          ctaLabel="Browse the job board"
          ctaHref={ROUTES.JOB_BOARD}
          visual={
            <div className="flex flex-col gap-4">
              <JobCard
                href={ROUTES.JOB_BOARD}
                title="Senior Ready-to-Wear Designer"
                company="Independent Studio"
                location="Remote / Mumbai"
                tags={['Draping', 'Ready-to-Wear']}
                salary="₹12–18L"
              />
              <JobCard
                href={ROUTES.JOB_BOARD}
                title="Textile & Print Design Intern"
                company="Independent Studio"
                location="Delhi NCR"
                tags={['Textiles', 'Print']}
              />
            </div>
          }
        />
      </div>

      <Reveal as="div" className="mt-24 grid gap-8 border-t border-beige pt-16 sm:grid-cols-3">
        {SECONDARY_FEATURES.map((feature) => (
          <div key={feature.title}>
            <feature.icon className="h-6 w-6 text-clay" strokeWidth={1.5} aria-hidden="true" />
            <h3 className="mt-3 font-display text-xl text-charcoal">{feature.title}</h3>
            <p className="mt-2 text-sm text-stone">{feature.description}</p>
          </div>
        ))}
      </Reveal>
    </section>
  );
}
