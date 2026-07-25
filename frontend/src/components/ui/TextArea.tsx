import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@utils/cn';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  ref?: React.Ref<HTMLTextAreaElement>;
}

export function TextArea({ label, error, className, id, ref, ...rest }: TextAreaProps) {
  const textareaId = id ?? rest.name;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label htmlFor={textareaId} className="text-sm font-medium text-charcoal">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        ref={ref}
        className={cn(
          'min-h-[6rem] rounded-lg border border-beige bg-linen px-3 py-2.5 text-sm text-charcoal',
          'placeholder:text-stone/70 focus:border-clay focus:outline-none focus:ring-1 focus:ring-clay',
          error && 'border-terracotta focus:border-terracotta focus:ring-terracotta',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        {...rest}
      />
      {error && (
        <p id={`${textareaId}-error`} className="text-xs text-terracotta">
          {error}
        </p>
      )}
    </div>
  );
}
