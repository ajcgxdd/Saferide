"use client";

import { CATEGORY_COLORS } from "@/lib/constants";

/* ---------------------------------------------------------------------------
 * DonutChart — incident mix by category (pure SVG).
 * ------------------------------------------------------------------------- */

interface Props {
  data: { category: string; count: number }[];
}

export function DonutChart({ data }: Props) {
  const total = data.reduce((s, d) => s + d.count, 0);
  const R = 62;
  const C = 2 * Math.PI * R;
  const segments = data.reduce<{
    category: string;
    fraction: number;
    offset: number;
  }[]>((result, datum) => {
    const fraction = total ? datum.count / total : 0;
    const offset = result.reduce((sum, segment) => sum + segment.fraction, 0);
    result.push({ category: datum.category, fraction, offset });
    return result;
  }, []);

  return (
    <div className="flex items-center gap-5">
      <div className="relative h-[150px] w-[150px] shrink-0">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={R}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="15"
          />
          {segments.map((segment) => {
            const d = data.find((datum) => datum.category === segment.category)!;
            return (
              <circle
                key={d.category}
                cx="75"
                cy="75"
                r={R}
                fill="none"
                stroke={CATEGORY_COLORS[d.category] ?? "#8b91ad"}
                strokeWidth="15"
                strokeDasharray={`${Math.max(0, segment.fraction * C - 2)} ${C - segment.fraction * C + 2}`}
                strokeDashoffset={-segment.offset * C}
                strokeLinecap="round"
                style={{ transition: "stroke-dasharray 0.8s ease, stroke-dashoffset 0.8s ease" }}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[24px] leading-none font-bold tabular-nums">
            {total}
          </span>
          <span className="mt-1 font-mono text-[8px] tracking-[0.2em] text-faint uppercase">
            reports
          </span>
        </div>
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        {data.slice(0, 6).map((d) => (
          <div key={d.category} className="flex items-center gap-2 text-[11.5px]">
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ background: CATEGORY_COLORS[d.category] ?? "#8b91ad" }}
            />
            <span className="truncate text-mute">{d.category}</span>
            <span className="ml-auto font-mono text-[10.5px] text-ink tabular-nums">
              {d.count}
            </span>
            <span className="w-8 text-right font-mono text-[9.5px] text-faint tabular-nums">
              {total ? Math.round((d.count / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
