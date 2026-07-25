import type { InputHTMLAttributes, ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label?: ReactNode;
  ref?: React.Ref<HTMLInputElement>;
}

export function Checkbox({ label, className, id, ref, ...rest }: CheckboxProps) {
  const checkboxId = id ?? rest.name;

  return (
    <label htmlFor={checkboxId} className="inline-flex cursor-pointer items-center gap-2 text-sm text-charcoal">
      <span className="relative inline-flex h-4 w-4 shrink-0">
        <input
          id={checkboxId}
          ref={ref}
          type="checkbox"
          className={cn(
            'peer absolute inset-0 h-4 w-4 appearance-none rounded border border-beige bg-linen transition-colors duration-150',
            'checked:border-clay checked:bg-clay',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-clay',
            'disabled:cursor-not-allowed disabled:opacity-60',
            className,
          )}
          {...rest}
        />
        <Icon
          icon={Check}
          size="xs"
          strokeWidth={3}
          className="pointer-events-none absolute inset-0 m-auto text-ivory opacity-0 peer-checked:opacity-100"
        />
      </span>
      {label}
    </label>
  );
}
