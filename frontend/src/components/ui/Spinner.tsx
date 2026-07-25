import { cn } from '@utils/cn';

interface SpinnerProps {
  className?: string;
  label?: string;
}

export function Spinner({ className, label = 'Loading' }: SpinnerProps) {
  return (
    <div className="flex items-center justify-center gap-2 text-stone" role="status">
      <span
        className={cn(
          'h-5 w-5 animate-spin rounded-full border-2 border-clay border-t-transparent',
          className,
        )}
        aria-hidden="true"
      />
      <span className="text-sm">{label}</span>
    </div>
  );
}
