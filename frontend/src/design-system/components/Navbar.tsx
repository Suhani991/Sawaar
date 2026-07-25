import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@design-system/utilities';

export interface NavbarItem {
  label: string;
  href: string;
  active?: boolean;
}

interface NavbarProps {
  brand?: ReactNode;
  items?: NavbarItem[];
  right?: ReactNode;
  className?: string;
}

/**
 * A generic top nav shell — logo/wordmark, a center item row, and a right
 * action cluster. Distinct from `@components/layout/Navbar`, which is wired
 * to live auth state and app routes; this one is presentational only so
 * pages/future migrations compose it with their own data.
 */
export function Navbar({ brand, items = [], right, className }: NavbarProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-10 flex items-center justify-between gap-6 border-b border-beige bg-ivory/85 px-6 py-3 backdrop-blur-sm',
        className,
      )}
    >
      <div className="flex items-center gap-10">
        {brand}
        {items.length > 0 && (
          <nav className="hidden items-center gap-6 md:flex">
            {items.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'text-eyebrow transition-colors duration-150',
                  item.active ? 'text-clay' : 'text-charcoal hover:text-clay',
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
      {right && <div className="flex items-center gap-4">{right}</div>}
    </header>
  );
}

/** The wordmark + tagline lockup shown in the reference image ("SAWAAR" / "STITCH YOUR STORY"). */
export function NavbarBrand({ tagline, href = '/' }: { tagline?: string; href?: string }) {
  return (
    <Link to={href} className="flex flex-col leading-none">
      <span className="font-display text-2xl font-semibold tracking-tight text-charcoal">SAWAAR</span>
      {tagline && <span className="text-eyebrow mt-0.5">{tagline}</span>}
    </Link>
  );
}
