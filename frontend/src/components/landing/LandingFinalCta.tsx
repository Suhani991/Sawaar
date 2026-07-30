import { Link } from 'react-router-dom';
import { Button, FlowerSketch, Reveal } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';

export function LandingFinalCta() {
  return (
    <section className="relative overflow-hidden bg-charcoal px-4 py-24 text-center sm:px-6 lg:px-8">
      <FlowerSketch size={220} className="pointer-events-none absolute -right-12 -top-12 text-ivory/10" />
      <Reveal as="div" className="relative mx-auto max-w-xl">
        <h2 className="font-display text-4xl text-ivory sm:text-5xl">Your story is worth stitching.</h2>
        <p className="mt-4 text-base text-ivory/70">
          Build a portfolio, get AI-assisted feedback, and find the people and roles that fit your craft.
        </p>
        <Link to={ROUTES.REGISTER} className="mt-8 inline-block">
          <Button className="bg-ivory px-8 py-3 text-base text-charcoal hover:bg-ivory/90">Join SAWAAR — it's free</Button>
        </Link>
      </Reveal>
    </section>
  );
}
