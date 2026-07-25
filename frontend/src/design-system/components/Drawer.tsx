import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@design-system/utilities';
import { useEscapeKey } from '../hooks/useEscapeKey';

type DrawerSide = 'left' | 'right';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  side?: DrawerSide;
  className?: string;
}

/** A slide-in panel — mobile navigation, filter panels, secondary detail views. */
export function Drawer({ isOpen, onClose, title, children, side = 'right', className }: DrawerProps) {
  const [shouldRender, setShouldRender] = useState(isOpen);

  useEffect(() => {
    if (isOpen) setShouldRender(true);
  }, [isOpen]);

  useEscapeKey(onClose, isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!shouldRender) return null;

  const sideClass = side === 'right' ? 'right-0' : 'left-0';
  const closedTransform = side === 'right' ? 'translate-x-full' : '-translate-x-full';

  return (
    <div className="fixed inset-0 z-30">
      <div
        className={cn(
          'absolute inset-0 bg-ivory/80 transition-opacity duration-300',
          isOpen ? 'opacity-100' : 'opacity-0',
        )}
        onMouseDown={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'ds-drawer-title' : undefined}
        onTransitionEnd={() => {
          if (!isOpen) setShouldRender(false);
        }}
        className={cn(
          'surface absolute top-0 h-full w-full max-w-sm overflow-y-auto p-6 transition-transform duration-300',
          sideClass,
          isOpen ? 'translate-x-0' : closedTransform,
          className,
        )}
      >
        {title && (
          <h2 id="ds-drawer-title" className="font-display text-lg font-semibold text-charcoal">
            {title}
          </h2>
        )}
        <div className={title ? 'mt-4' : undefined}>{children}</div>
      </div>
    </div>
  );
}
