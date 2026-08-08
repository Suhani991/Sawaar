import { Link, Outlet } from 'react-router-dom';
import { BotanicalSpray, LeafSketch, Logo, SkipLink } from '@design-system/components';
import { ROUTES } from '@constants/routes.constants';

/**
 * The shared split-screen shell for every auth page (Login, Register,
 * Forgot/Reset Password, Email Verification) — a constant editorial brand
 * panel on the left, the page-specific form in the right/only panel via
 * `<Outlet/>`. Deliberately separate from `MainLayout`/`AdminLayout` (same
 * pattern as that existing pair): a logged-out auth screen shouldn't carry
 * the app's dashboard `Navbar`.
 *
 * No photography asset exists in this codebase (no marketing-image
 * pipeline — only user-uploaded Cloudinary content), so the "editorial
 * photography" feel comes from typography, whitespace and botanical
 * line-art instead of an invented image URL.
 */
export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <SkipLink />
      {/* Desktop editorial panel */}
      <div className="relative hidden overflow-hidden bg-sand lg:flex lg:w-2/5 lg:shrink-0 lg:flex-col lg:justify-between lg:p-12">
        <Link to={ROUTES.HOME} aria-label="SAWAAR home" className="inline-block text-charcoal">
          <Logo variant="horizontal" size={44} />
        </Link>

        <div className="max-w-sm">
          <p className="text-eyebrow text-clay">Stitch Your Story</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-charcoal">
            Where fashion designers build their story.
          </h1>
          <p className="mt-4 text-sm text-stone">
            A quiet, considered space for portfolios, collaboration and craft — not another feed to
            scroll.
          </p>
        </div>

        <p className="text-xs text-stone">
          © {new Date().getFullYear()} SAWAAR. All rights reserved.
        </p>

        <BotanicalSpray
          size={300}
          className="pointer-events-none absolute -bottom-16 -left-14 text-clay/[0.10]"
        />
        <LeafSketch
          size={120}
          className="pointer-events-none absolute right-8 top-24 text-olive-500/[0.08]"
        />
      </div>

      {/* Mobile / tablet brand strip */}
      <div className="flex items-center justify-between border-b border-beige bg-sand px-6 py-4 lg:hidden">
        <Link to={ROUTES.HOME} aria-label="SAWAAR home" className="inline-block text-charcoal">
          <Logo variant="horizontal" size={32} />
        </Link>
        <p className="text-eyebrow text-clay">Stitch Your Story</p>
      </div>

      {/* Form panel */}
      <div
        id="main-content"
        className="animate-fade-in flex flex-1 items-center justify-center bg-ivory px-4 py-12 sm:px-8"
      >
        <div className="w-full max-w-md">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
