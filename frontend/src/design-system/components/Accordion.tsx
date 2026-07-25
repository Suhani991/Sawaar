import { useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@design-system/utilities';
import { Icon } from './Icon';

export interface AccordionItem {
  id: string;
  title: string;
  content: ReactNode;
}

interface AccordionProps {
  items: AccordionItem[];
  allowMultiple?: boolean;
  defaultOpenIds?: string[];
  className?: string;
}

export function Accordion({ items, allowMultiple = false, defaultOpenIds = [], className }: AccordionProps) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set(defaultOpenIds));

  function toggle(id: string): void {
    setOpenIds((prev) => {
      const isOpen = prev.has(id);
      if (allowMultiple) {
        const next = new Set(prev);
        if (isOpen) next.delete(id);
        else next.add(id);
        return next;
      }
      return isOpen ? new Set() : new Set([id]);
    });
  }

  return (
    <div className={cn('surface divide-y divide-beige rounded-2xl', className)}>
      {items.map((item) => {
        const isOpen = openIds.has(item.id);
        return (
          <div key={item.id}>
            <button
              type="button"
              onClick={() => toggle(item.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm font-medium text-charcoal"
            >
              {item.title}
              <Icon
                icon={ChevronDown}
                size="sm"
                className={cn('shrink-0 text-stone transition-transform duration-200', isOpen && 'rotate-180')}
              />
            </button>
            {isOpen && <div className="animate-fade-in px-6 pb-4 text-sm text-stone">{item.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
