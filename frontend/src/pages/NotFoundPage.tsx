import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="font-display text-3xl font-semibold text-ivory-50">404 — Page not found</h1>
      <Link to="/" className="text-gold-400 underline underline-offset-2 hover:text-gold-300">
        Back to home
      </Link>
    </section>
  );
}
