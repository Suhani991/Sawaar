import type { ReactNode } from 'react';
import { cn } from '@design-system/utilities';

interface HeroContainerProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  action?: ReactNode;
  imageUrl?: string;
  /** A botanical accent (see `@design-system/components/botanical`), positioned bottom-left. */
  decoration?: ReactNode;
  className?: string;
}

/**
 * The "Create. Inspire. Elevate." hero pattern from the reference image — a
 * single rounded-2xl panel, full-bleed photography, and an eyebrow/serif
 * headline/CTA stack over a legibility scrim. The scrim is a functional
 * text-legibility wash (ivory → transparent), not a decorative gradient —
 * the design system otherwise avoids gradients entirely.
 */
export function HeroContainer({ eyebrow, title, description, action, imageUrl, decoration, className }: HeroContainerProps) {
  return (
    <div className={cn('surface relative overflow-hidden rounded-2xl', className)}>
      {imageUrl && (
        <>
          <img src={imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-r from-ivory via-ivory/60 to-transparent" aria-hidden="true" />
        </>
      )}
      <div className="relative flex flex-col gap-4 p-10 md:max-w-md">
        {eyebrow && <p className="text-eyebrow text-clay">{eyebrow}</p>}
        <h1 className="font-display text-4xl leading-tight text-charcoal md:text-5xl">{title}</h1>
        {description && <p className="text-sm text-stone">{description}</p>}
        {action}
      </div>
      {decoration && (
        <div className="absolute bottom-4 left-4 opacity-70" aria-hidden="true">
          {decoration}
        </div>
      )}
    </div>
  );
}
