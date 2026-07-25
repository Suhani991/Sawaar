import { Search, X } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  'aria-label'?: string;
}

/**
 * A generic, presentational search field — pill-shaped per the reference
 * image. Distinct from `@components/search/GlobalSearchBar`, which is wired
 * to the live search API/autocomplete; this one is pure value/onChange for
 * any future in-page search or filter use.
 */
export function SearchBar({
  value,
  onChange,
  onSubmit,
  placeholder = 'Search…',
  className,
  autoFocus,
  ...rest
}: SearchBarProps) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.();
      }}
      className={cn(
        'flex items-center gap-2 rounded-full border border-beige bg-linen px-4 py-2 transition-colors duration-150 focus-within:border-clay',
        className,
      )}
    >
      <Icon icon={Search} size="sm" className="text-stone" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        aria-label={rest['aria-label'] ?? placeholder}
        className="min-w-0 flex-1 bg-transparent text-sm text-charcoal placeholder:text-stone/70 focus:outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="text-stone transition-colors duration-150 hover:text-charcoal"
        >
          <Icon icon={X} size="xs" />
        </button>
      )}
    </form>
  );
}
