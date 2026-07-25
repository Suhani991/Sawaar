import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@design-system/utilities';

interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: ReactNode;
  ref?: React.Ref<HTMLInputElement>;
}

export function Radio({ label, className, id, ref, ...rest }: RadioProps) {
  const radioId = id ?? rest.name;

  return (
    <label htmlFor={radioId} className="inline-flex cursor-pointer items-center gap-2 text-sm text-charcoal">
      <span className="relative inline-flex h-4 w-4 shrink-0">
        <input
          id={radioId}
          ref={ref}
          type="radio"
          className={cn(
            'peer absolute inset-0 h-4 w-4 appearance-none rounded-full border border-beige bg-linen transition-colors duration-150',
            'checked:border-clay',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay',
            'disabled:cursor-not-allowed disabled:opacity-60',
            className,
          )}
          {...rest}
        />
        <span className="pointer-events-none absolute inset-0 m-auto h-2 w-2 scale-0 rounded-full bg-clay transition-transform duration-150 peer-checked:scale-100" />
      </span>
      {label}
    </label>
  );
}
