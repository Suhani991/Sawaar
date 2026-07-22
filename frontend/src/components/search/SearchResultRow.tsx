import { Link } from 'react-router-dom';

interface SearchResultRowProps {
  to: string;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
  icon?: string;
  onClick?: () => void;
}

/** A single compact row in the search-bar dropdown — full Card components (JobCard, PortfolioCard, ...) are for grid results pages, not a tight dropdown. */
export function SearchResultRow({ to, title, subtitle, imageUrl, icon, onClick }: SearchResultRowProps) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="flex items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-obsidian-800/60"
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-obsidian-700 text-sm">
        {imageUrl ? <img src={imageUrl} alt="" className="h-full w-full object-cover" /> : (icon ?? '·')}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm text-ivory-100">{title}</p>
        {subtitle && <p className="truncate text-xs text-ivory-500">{subtitle}</p>}
      </div>
    </Link>
  );
}
