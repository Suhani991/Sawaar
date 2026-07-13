interface TrendBarDatum {
  label: string;
  value: number;
  /** Per-row scale override — score factors each cap at a different number of points. */
  max?: number;
}

interface TrendBarsProps {
  title: string;
  data: TrendBarDatum[];
  /** Default upper bound — 100 for percentages. Overridden per row by `datum.max`. */
  max?: number;
  /** Rendered after each value ("%" for distributions, "" for raw points). */
  suffix?: string;
  emptyMessage?: string;
}

const BAR_HEIGHT = 8;

/**
 * Horizontal magnitude bars — one hue for every bar (never a value-ramp on
 * nominal categories: that would double-encode length as color and burn the
 * only free channel). Values sit at the bar tip in ivory text, so nothing is
 * gated behind a tooltip. Single series, so no legend — the title names it.
 */
export function TrendBars({
  title,
  data,
  max = 100,
  suffix = '%',
  emptyMessage = 'Not enough data yet.',
}: TrendBarsProps) {
  return (
    <section>
      {title && <h3 className="font-display text-sm text-gold-400">{title}</h3>}

      {data.length === 0 ? (
        <p className="mt-2 text-xs text-ivory-600">{emptyMessage}</p>
      ) : (
        <ul className={title ? 'mt-3 flex flex-col gap-2.5' : 'flex flex-col gap-2.5'}>
          {data.map((datum) => {
            const scale = datum.max ?? max;
            const ratio = scale === 0 ? 0 : Math.max(0, Math.min(1, datum.value / scale));
            return (
              <li key={datum.label} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-2">
                <span className="truncate text-xs capitalize text-ivory-400" title={datum.label}>
                  {datum.label}
                </span>

                {/* Track is one step off the surface; the bar carries the value. */}
                <span
                  className="w-full overflow-hidden rounded-full bg-obsidian-700"
                  style={{ height: BAR_HEIGHT }}
                >
                  <span
                    className="block h-full rounded-r-[4px] bg-gold-500"
                    style={{ width: `${ratio * 100}%` }}
                  />
                </span>

                {/* Value at the tip, in a text token — never the data color. */}
                <span className="text-right text-xs tabular-nums text-ivory-400">
                  {Math.round(datum.value)}
                  {suffix}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
