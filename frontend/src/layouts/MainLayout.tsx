import { Outlet } from 'react-router-dom';
import { Navbar } from '@components/layout/Navbar';
import { AppSidebar } from '@components/layout/Sidebar';
import { Drawer, Footer, SkipLink } from '@design-system/components';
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
 * `<Outlet/>` is intentionally left width/padding-unconstrained here: every
 * existing page already sets its own `mx-auto max-w-{5,6}xl px-4 py-10`
 * wrapper, and stacking a layout-level container on top would visibly
 * shrink their content area. New pages should use
 * `mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8` as the standard page
 * container going forward (matches the existing `containerWidth.content`
 * design token) instead of inventing their own.
 */
export function MainLayout() {
  const mobileNav = useDisclosure();
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <div className="flex min-h-screen">
      <SkipLink />
      <AppSidebar />

      <div className="flex min-h-screen flex-1 flex-col">
        <Navbar onOpenMenu={mobileNav.open} />
        <main id="main-content" className="animate-fade-in flex-1">
          <Outlet />
        </main>
        {!isLoading && !isAuthenticated && (
          <Footer
            statement="A considered home for fashion designers — portfolios, AI-assisted craft feedback, and a job market built only for this industry."
            columns={[
              { title: 'Platform', links: [{ label: 'Home', href: ROUTES.HOME }, { label: 'Job Board', href: ROUTES.JOB_BOARD }] },
              { title: 'Account', links: [{ label: 'Sign in', href: ROUTES.LOGIN }, { label: 'Join', href: ROUTES.REGISTER }] },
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
