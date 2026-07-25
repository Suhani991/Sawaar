import { useCallback, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { ToastContext, type ToastItem, type ToastOptions, type ToastTone } from '../hooks/ToastContext';
import { Icon } from './Icon';

const TONE_ICON: Record<ToastTone, LucideIcon> = {
  neutral: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
};

// Plain Tailwind utilities only (no `.surface`) — `.surface` is unlayered
// CSS, so a Tailwind border-color utility applied alongside it can never
// override its hard-coded beige border. See docs/COMPONENT-LIBRARY.md.
const TONE_BORDER_CLASS: Record<ToastTone, string> = {
  neutral: 'border-beige',
  success: 'border-sage/40',
  warning: 'border-honey/40',
  error: 'border-terracotta/40',
};

const TONE_ICON_CLASS: Record<ToastTone, string> = {
  neutral: 'text-stone',
  success: 'text-sage',
  warning: 'text-honey',
  error: 'text-terracotta',
};

let idCounter = 0;

/** Mount once near the app root. Descendants call `useToast()` to enqueue a toast. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (options: ToastOptions): string => {
      idCounter += 1;
      const id = `toast-${idCounter}`;
      const item: ToastItem = {
        id,
        title: options.title,
        description: options.description,
        tone: options.tone ?? 'neutral',
        duration: options.duration ?? 4000,
      };
      setToasts((prev) => [...prev, item]);
      if (item.duration > 0) {
        setTimeout(() => dismiss(id), item.duration);
      }
      return id;
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2" aria-live="polite">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={cn(
              'animate-slide-up pointer-events-auto flex items-start gap-3 rounded-xl border bg-linen p-4 shadow-floating',
              TONE_BORDER_CLASS[item.tone],
            )}
          >
            <Icon icon={TONE_ICON[item.tone]} size="sm" className={cn('mt-0.5 shrink-0', TONE_ICON_CLASS[item.tone])} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-charcoal">{item.title}</p>
              {item.description && <p className="mt-0.5 text-xs text-stone">{item.description}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss"
              className="text-stone transition-colors duration-150 hover:text-charcoal"
            >
              <Icon icon={X} size="xs" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
