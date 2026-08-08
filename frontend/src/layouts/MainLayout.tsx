import { Outlet } from 'react-router-dom';
import { Navbar } from '@components/layout/Navbar';
import { AppSidebar } from '@components/layout/Sidebar';
import { BotanicalSpray, Drawer, Footer, PageEnd, SkipLink } from '@design-system/components';
import { useDisclosure } from '@design-system/hooks';
import { useAuth } from '@hooks/useAuth';
import { ROUTES } from '@constants/routes.constants';

/**
 * The shared authenticated-app shell: a fixed left sidebar (hidden below
 * `lg`, reachable instead via a slide-in `Drawer` reusing the exact same
 * `AppSidebar`), the top `Navbar`, and the routed page content. Logged-out
 * screens (e.g. `HomePage`) render the same shell — `AppSidebar`/the
 * hamburger simply render nothing without a signed-in user.
 *
 * The document itself is the only scroller: the sidebar is a `sticky`
 * full-height column rather than a `fixed` overlay, so the content column
 * keeps its natural flow width and nothing has to be offset by hand. Signed-in
 * pages close on `PageEnd` (a silent band, not a footer); signed-out pages get
 * the real marketing `Footer` instead.
 *
 * `<Outlet/>` is intentionally left width/padding-unconstrained here: every
 * existing page already sets its own `mx-auto max-w-{5,6}xl px-4 py-10`
 * wrapper, and stacking a layout-level container on top would visibly
 * shrink their content area. New pages should use
 * `mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8` as the standard page
 * container going forward (matches the existing `containerWidth.content`
 * design token) instead of inventing their own.
 *
 * The two botanical sketches are fixed, `-z-10`, and `pointer-events-none` —
 * pure background paint behind the real layout, not a layout participant.
 * They don't reflow anything, scroll, or intercept clicks; every page
 * inherits them for free without any per-page wiring.
 */
export function MainLayout() {
  const mobileNav = useDisclosure();
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="flex min-h-screen">
      <SkipLink />
      <BotanicalSpray
        size={420}
        className="pointer-events-none fixed -right-24 -top-28 -z-10 rotate-[18deg] text-clay/[0.09]"
      />
      {/* Pushed far enough below the fold that only the crown of the spray
          rises into view — anchored any higher and its stem cuts a visible
          diagonal straight through the reading column. */}
      <BotanicalSpray
        size={300}
        flip
        className="pointer-events-none fixed -bottom-56 left-64 -z-10 text-olive-500/[0.07]"
      />
      <AppSidebar />

      <div className="flex min-h-screen flex-1 flex-col">
        <Navbar onOpenMenu={mobileNav.open} />
        <main id="main-content" className="animate-fade-in flex-1">
          <Outlet />
        </main>
        {!isLoading && isAuthenticated && <PageEnd />}
        {!isLoading && !isAuthenticated && (
          <Footer
            statement="A considered home for fashion designers — portfolios, AI-assisted craft feedback, and a job market built only for this industry."
            columns={[
              {
                title: 'Platform',
                links: [
                  { label: 'Home', href: ROUTES.HOME },
                  { label: 'Job Board', href: ROUTES.JOB_BOARD },
                ],
              },
              {
                title: 'Account',
                links: [
                  { label: 'Sign in', href: ROUTES.LOGIN },
                  { label: 'Join', href: ROUTES.REGISTER },
                ],
              },
            ]}
          />
        )}
      </div>

      <Drawer isOpen={mobileNav.isOpen} onClose={mobileNav.close} side="left">
        <AppSidebar variant="drawer" onNavigate={mobileNav.close} />
      </Drawer>
    </div>
  );
}
