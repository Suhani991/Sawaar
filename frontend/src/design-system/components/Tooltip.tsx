import type { ReactElement } from 'react';
import { cn } from '@design-system/utilities';
import { useDisclosure } from '../hooks/useDisclosure';

type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

const PLACEMENT_CLASS: Record<TooltipPlacement, string> = {
  top: 'bottom-full left-1/2 mb-2 -translate-x-1/2',
  bottom: 'top-full left-1/2 mt-2 -translate-x-1/2',
  left: 'right-full top-1/2 mr-2 -translate-y-1/2',
  right: 'left-full top-1/2 ml-2 -translate-y-1/2',
};

interface TooltipProps {
  label: string;
  children: ReactElement;
  placement?: TooltipPlacement;
}

/** A minimal hover/focus label — for icon-only buttons and truncated text. No portal; fine for in-flow trigger elements. */
export function Tooltip({ label, children, placement = 'top' }: TooltipProps) {
  const { isOpen, open, close } = useDisclosure();

  return (
    <span className="relative inline-flex" onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close}>
      {children}
      {isOpen && (
        <span
          role="tooltip"
          className={cn(
            'animate-fade-in pointer-events-none absolute z-[60] whitespace-nowrap rounded-md bg-charcoal px-2.5 py-1.5 text-xs text-ivory shadow-floating',
            PLACEMENT_CLASS[placement],
          )}
        >
          {label}
        </span>
      )}
    </span>
  );
}
