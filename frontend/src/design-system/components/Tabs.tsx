import { cn } from '@design-system/utilities';

export interface TabItem {
  value: string;
  label: string;
}

interface TabsProps {
  tabs: TabItem[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

/** Underlined tab row — matches the "Following / Trending / Latest" pattern in the reference image. */
export function Tabs({ tabs, value, onChange, className }: TabsProps) {
  return (
    <div role="tablist" className={cn('flex items-center gap-6 border-b border-beige', className)}>
      {tabs.map((tab) => {
        const isActive = tab.value === value;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.value)}
            className={cn(
              '-mb-px border-b-2 pb-2 text-sm font-medium transition-colors duration-200',
              isActive ? 'border-clay text-charcoal' : 'border-transparent text-stone hover:text-charcoal',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
