import { Accordion, Reveal } from '@design-system/components';
import type { AccordionItem } from '@design-system/components';

const FAQ_ITEMS: AccordionItem[] = [
  {
    id: 'who-for',
    title: 'Who is SAWAAR for?',
    content:
      'Fashion designers building a portfolio and career, and the recruiters or studios looking to hire them — students, freelancers, and working designers alike.',
  },
  {
    id: 'free',
    title: 'Is SAWAAR free to use?',
    content: 'Yes. Every feature described on this page — portfolios, AI feedback, community, and the job board — is free to use.',
  },
  {
    id: 'ai-feedback',
    title: 'How does the AI feedback actually work?',
    content:
      "StyleSense analyzes each upload for garment type, fabric, color palette, and technique. TrendPulse then scores the project against current fashion-cycle data. Both are shown as plain-language insight, not a raw model score.",
  },
  {
    id: 'public',
    title: 'Is my portfolio visible to everyone?',
    content:
      "You choose. Each project can be public, or visible only to people you're connected with — the same visibility control the rest of the platform's content uses.",
  },
  {
    id: 'recruiters',
    title: 'Can recruiters post jobs and search candidates?',
    content:
      'Yes — recruiters get a job board, an applicant pipeline, and TalentMatch-ranked candidate recommendations based on portfolio strength, not keyword-matched résumés.',
  },
  {
    id: 'different',
    title: "What makes this different from Instagram or LinkedIn?",
    content:
      "Neither was built for fashion specifically. SAWAAR's AI feedback understands garment construction, not just image content; its job board and recruiter tools are scoped to the industry; and its feed is a single-subject community, not an algorithmic general-interest feed.",
  },
];

export function LandingFaq() {
  return (
    <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
      <Reveal as="div" className="text-center">
        <p className="text-eyebrow text-clay">Questions</p>
        <h2 className="mt-3 font-display text-4xl text-charcoal sm:text-5xl">Frequently asked</h2>
      </Reveal>
      <Reveal as="div" delayMs={100} className="mt-10">
        <Accordion items={FAQ_ITEMS} />
      </Reveal>
    </section>
  );
}
