import { Link } from 'react-router-dom';
import { cn } from '@design-system/utilities';
import { Logo } from './Logo';

export interface FooterColumn {
  title: string;
  links: Array<{ label: string; href: string }>;
}

interface FooterProps {
  columns?: FooterColumn[];
  /** A one-line brand statement shown under the logo/tagline lockup. */
  statement?: string;
  className?: string;
}

export function Footer({ columns = [], statement, className }: FooterProps) {
  return (
    <footer className={cn('border-t border-beige bg-sand px-6 py-12', className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-10 md:flex-row md:justify-between">
        <div className="max-w-xs">
          <Logo variant="horizontal" size={40} />
          {statement && <p className="mt-4 text-sm text-stone">{statement}</p>}
        </div>

        {columns.length > 0 && (
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title} className="flex flex-col gap-2">
                <p className="text-eyebrow">{column.title}</p>
                {column.links.map((link) => (
                  <Link
                    key={link.href}
                    to={link.href}
                    className="text-sm text-stone transition-colors duration-150 hover:text-clay"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
      <p className="mx-auto mt-10 max-w-6xl text-xs text-stone">© {new Date().getFullYear()} SAWAAR. All rights reserved.</p>
    </footer>
  );
}
