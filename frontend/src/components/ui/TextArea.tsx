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
        <label htmlFor={textareaId} className="text-sm font-medium text-ivory-200">
          {label}
        </label>
      )}
      <textarea
        id={textareaId}
        ref={ref}
        className={cn(
          'min-h-[6rem] rounded-lg border border-obsidian-500 bg-obsidian-800/80 px-3 py-2.5 text-sm text-ivory-50',
          'placeholder:text-ivory-600 focus:border-gold-500 focus:outline-none focus:ring-1 focus:ring-gold-500',
          error && 'border-red-600 focus:border-red-500 focus:ring-red-500',
          className,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        {...rest}
      />
      {error && (
        <p id={`${textareaId}-error`} className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
