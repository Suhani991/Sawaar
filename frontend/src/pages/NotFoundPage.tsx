import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '@components/ui/Button';
import { EmptyState, FlowerSketch } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';

export function NotFoundPage() {
  return (
    <section className="relative flex min-h-[70vh] flex-col items-center justify-center overflow-hidden px-6 text-center">
      <FlowerSketch
        size={220}
        className="pointer-events-none absolute -bottom-10 -left-10 text-rose-300/[0.10]"
      />
      <p className="text-eyebrow">404</p>
      <h1 className="sr-only">This page has wandered off</h1>
      <EmptyState
        icon={Compass}
        title="This page has wandered off"
        description="The page you're looking for doesn't exist, or may have moved."
        action={
          <Link to={ROUTES.HOME}>
            <Button variant="secondary">Back to home</Button>
          </Link>
        }
      />
    </section>
  );
}
