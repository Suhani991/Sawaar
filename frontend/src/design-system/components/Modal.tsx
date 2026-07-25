import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { Icon } from './Icon';

type ModalSize = 'sm' | 'md' | 'lg';

const SIZE_CLASS: Record<ModalSize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: ModalSize;
  className?: string;
}

/**
 * The canonical modal — same inline-overlay shape existing feature modals
 * (`ApplyJobModal`, `CreatePostModal`, …) already use by hand
 * (`fixed inset-0 … bg-ivory/80`), now reusable. New overlay code should
 * build on this rather than repeating the pattern; existing modals can
 * migrate onto it in a later pass.
 */
export function Modal({ isOpen, onClose, title, children, size = 'md', className }: ModalProps) {
  useEscapeKey(onClose, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-ivory/80 px-4 py-10"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'ds-modal-title' : undefined}
        className={cn('surface animate-scale-in w-full rounded-2xl p-6', SIZE_CLASS[size], className)}
      >
        <div className="flex items-center justify-between gap-4">
          {title && (
            <h2 id="ds-modal-title" className="font-display text-lg font-semibold text-charcoal">
              {title}
            </h2>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-auto text-stone transition-colors duration-150 hover:text-charcoal"
          >
            <Icon icon={X} size="sm" />
          </button>
        </div>
        <div className={title ? 'mt-4' : undefined}>{children}</div>
      </div>
    </div>
  );
}
