import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-3xl font-semibold text-charcoal">404 — Page not found</h1>
      <Link to="/" className="text-clay underline underline-offset-2 hover:text-clay">
        Back to home
      </Link>
    </section>
  );
}
