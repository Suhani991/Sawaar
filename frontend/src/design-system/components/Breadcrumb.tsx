import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Breadcrumb" className={cn('flex items-center gap-2 text-sm text-stone', className)}>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <Fragment key={item.label}>
            {item.href && !isLast ? (
              <Link to={item.href} className="transition-colors duration-150 hover:text-clay">
                {item.label}
              </Link>
            ) : (
              <span className={isLast ? 'text-charcoal' : undefined} aria-current={isLast ? 'page' : undefined}>
                {item.label}
              </span>
            )}
            {!isLast && <Icon icon={ChevronRight} size="xs" className="text-beige" />}
          </Fragment>
        );
      })}
    </nav>
  );
}
