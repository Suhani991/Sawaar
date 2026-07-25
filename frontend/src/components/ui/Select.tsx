import type { ReactNode, SelectHTMLAttributes } from 'react';
import { cn } from '@utils/cn';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  children: ReactNode;
  ref?: React.Ref<HTMLSelectElement>;
}

/**
 * The select primitive — the last form control that wasn't in the design system
 * (its class string was copy-pasted into four pages, so a token change would
 * have silently missed it). Mirrors Input/TextArea exactly.
 */
export function Select({ label, error, className, id, children, ref, ...rest }: SelectProps) {
  const selectId = id ?? rest.name;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={selectId} className="text-sm font-medium text-charcoal">
          {label}
        </label>
      )}
      <select
        id={selectId}
        ref={ref}
        className={cn(
          'rounded-lg border border-beige bg-linen px-3 py-2.5 text-sm text-charcoal',
          'focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay',
          error && 'border-terracotta focus:border-terracotta focus:ring-terracotta',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${selectId}-error` : undefined}
        {...rest}
      >
        {children}
      </select>
      {error && (
        <p id={`${selectId}-error`} className="text-xs text-terracotta">
          {error}
        </p>
      )}
    </div>
  );
}
