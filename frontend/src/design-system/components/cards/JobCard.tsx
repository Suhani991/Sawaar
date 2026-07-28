import { Link } from 'react-router-dom';
import { cn } from '@design-system/utilities';
import { Tag } from '../Tag';

interface JobCardProps {
  href: string;
  title: string;
  company: string;
  location?: string;
  logoUrl?: string | null;
  tags?: string[];
  salary?: string;
  postedAt?: string;
  className?: string;
}

export function JobCard({ href, title, company, location, logoUrl, tags = [], salary, postedAt, className }: JobCardProps) {
  return (
    <Link to={href} className={cn('surface hover-lift block rounded-2xl p-5', className)}>
      <div className="flex items-start gap-4">
        <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">
          {logoUrl ? (
            <img src={logoUrl} alt={company} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm font-medium text-clay">
              {company.slice(0, 2).toUpperCase()}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg text-charcoal">{title}</p>
          <p className="text-sm text-stone">
            {company}
            {location ? ` • ${location}` : ''}
          </p>
        </div>
        {postedAt && <span className="shrink-0 text-xs text-stone">{postedAt}</span>}
      </div>

      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {tags.map((tag, i) => (
            <Tag key={`${tag}-${i}`}>{tag}</Tag>
          ))}
        </div>
      )}

      {salary && <p className="mt-3 text-sm font-medium text-clay">{salary}</p>}
    </Link>
  );
}
