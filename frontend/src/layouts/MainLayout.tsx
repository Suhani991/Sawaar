import { Outlet } from 'react-router-dom';

/**
 * Shell layout for all public/authenticated pages once the navbar/sidebar exist.
 * Kept intentionally minimal in Sprint 1 — just proves the route tree renders
 * through a shared layout, per docs/ARCHITECTURE.md § 11.3.
 */
export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}
