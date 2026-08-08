import { cn } from '@design-system/utilities';

interface BotanicalSprayProps {
  className?: string;
  size?: number;
  /** Mirrors the spray horizontally so a pair can frame opposite corners without looking cloned. */
  flip?: boolean;
}

/**
 * A larger, fine-line floral spray — a curving stem carrying three blooms and
 * a run of leaves. Where `FlowerSketch`/`LeafSketch` are single small motifs
 * (a corner glyph, an inline accent), this is the piece meant to fill a real
 * expanse of empty page: a full corner, the dead space beside a card grid, the
 * back of a section.
 *
 * Stroke-only and `currentColor`-driven like its siblings, so callers set the
 * tint and opacity with a text utility. Intended to sit at 5–10% opacity —
 * decorative texture that never competes with content, always `aria-hidden`.
 */
export function BotanicalSpray({ className, size = 320, flip = false }: BotanicalSprayProps) {
  return (
    <svg
      width={size}
      height={size * 1.25}
      viewBox="0 0 240 300"
      fill="none"
      className={cn('text-taupe', className)}
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
      aria-hidden="true"
    >
      <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" fill="none">
        {/* Main stem, sweeping up and to the right */}
        <path d="M36 296C36 240 52 186 88 146C118 112 150 88 176 62" />
        {/* Secondary stem */}
        <path d="M52 262C74 232 86 202 92 168" />

        {/* Leaves along the main stem */}
        <ellipse cx="52" cy="248" rx="24" ry="9" transform="rotate(-52 52 248)" />
        <ellipse cx="66" cy="212" rx="22" ry="8.5" transform="rotate(-50 66 212)" />
        <ellipse cx="84" cy="178" rx="21" ry="8" transform="rotate(-46 84 178)" />
        <ellipse cx="106" cy="146" rx="19" ry="7.5" transform="rotate(-40 106 146)" />
        <ellipse cx="132" cy="118" rx="17" ry="7" transform="rotate(-36 132 118)" />

        {/* Leaves on the secondary stem, mirrored the other way */}
        <ellipse cx="74" cy="228" rx="17" ry="7" transform="rotate(38 74 228)" />
        <ellipse cx="86" cy="196" rx="15" ry="6.5" transform="rotate(34 86 196)" />

        {/* Bloom — five petals, at the tip of the main stem */}
        <g>
          <ellipse cx="182" cy="52" rx="9" ry="15" />
          <ellipse cx="182" cy="52" rx="9" ry="15" transform="rotate(72 182 52)" />
          <ellipse cx="182" cy="52" rx="9" ry="15" transform="rotate(144 182 52)" />
          <ellipse cx="182" cy="52" rx="9" ry="15" transform="rotate(216 182 52)" />
          <ellipse cx="182" cy="52" rx="9" ry="15" transform="rotate(288 182 52)" />
          <circle cx="182" cy="52" r="3.5" />
        </g>

        {/* Smaller bud off a side shoot */}
        <path d="M120 132C136 118 148 100 152 80" />
        <g>
          <ellipse cx="153" cy="70" rx="6" ry="10" />
          <ellipse cx="153" cy="70" rx="6" ry="10" transform="rotate(60 153 70)" />
          <ellipse cx="153" cy="70" rx="6" ry="10" transform="rotate(120 153 70)" />
          <circle cx="153" cy="70" r="2.5" />
        </g>

        {/* Third, smallest bloom low on the secondary stem */}
        <g>
          <ellipse cx="96" cy="152" rx="5" ry="8.5" />
          <ellipse cx="96" cy="152" rx="5" ry="8.5" transform="rotate(60 96 152)" />
          <ellipse cx="96" cy="152" rx="5" ry="8.5" transform="rotate(120 96 152)" />
        </g>
      </g>
    </svg>
  );
}
