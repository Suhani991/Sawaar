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
        <label htmlFor={inputId} className="text-sm font-medium text-ivory-200">
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={ref}
        className={cn(
          'rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50',
          'placeholder:text-ivory-600 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500',
          error && 'border-red-600 focus:border-red-500 focus:ring-red-500',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...rest}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
