import type { InputHTMLAttributes } from 'react';
import { cn } from '@utils/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  ref?: React.Ref<HTMLInputElement>;
}

export function Input({ label, error, className, id, ref, ...rest }: InputProps) {
  const inputId = id ?? rest.name;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-charcoal">
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={ref}
        className={cn(
          'rounded-lg border border-beige bg-linen px-3 py-2.5 text-sm text-charcoal',
          'placeholder:text-stone/70 focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay',
          error && 'border-terracotta focus:border-terracotta focus:ring-terracotta',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...rest}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-terracotta">
          {error}
        </p>
      )}
    </div>
  );
}
