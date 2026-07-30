import { FabricTexture, Reveal } from '@design-system/components';

/**
 * Honest, text-led mission copy — no fabricated "meet the team" bios or
 * photography exist to build a conventional About section from, so this
 * leans on the same typography-and-whitespace treatment `AuthLayout` already
 * uses in place of marketing photography.
 */
export function LandingAbout() {
  return (
    <section className="relative overflow-hidden bg-sand px-4 py-20 sm:px-6 lg:px-8">
      <FabricTexture className="pointer-events-none absolute inset-0 opacity-60" />
      <Reveal as="div" className="relative mx-auto max-w-2xl text-center">
        <p className="text-eyebrow text-clay">Why SAWAAR exists</p>
        <h2 className="mt-3 font-display text-4xl text-charcoal sm:text-5xl">
          Fashion designers deserve better than a generic feed.
        </h2>
        <p className="mt-6 text-base text-stone">
          Most professional networks are built for résumés, not portfolios — and most portfolio sites are built
          for photographers, not garment construction. SAWAAR is a working space built around the way fashion
          designers actually think: process, materials, technique, and craft, presented with the same care a
          well-made garment gets. It's where a portfolio, a critique, a collaborator, and a job offer can all
          live in one considered place — not scattered across a résumé, a feed, and a job board that was never
          built for this discipline.
        </p>
      </Reveal>
    </section>
  );
}
