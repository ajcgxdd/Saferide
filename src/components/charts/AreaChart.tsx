"use client";

import { useMemo, useRef, useState } from "react";

/* ---------------------------------------------------------------------------
 * AreaChart — incidents-per-hour trend with hover readout (pure SVG).
 * ------------------------------------------------------------------------- */

const W = 560;
const H = 190;
const PAD_L = 8;
const PAD_R = 8;
const PAD_T = 18;
const PAD_B = 26;

interface Props {
  data: { hour: number; count: number }[];
  accent?: string;
}

function smoothPath(pts: [number, number][]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2[0]} ${p2[1]}`;
  }
  return d;
}

const TICKS: [number, string][] = [
  [0, "12A"],
  [6, "6A"],
  [12, "12P"],
  [18, "6P"],
  [23, "11P"],
];

export function AreaChart({ data, accent = "#7c6cff" }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [hover, setHover] = useState<number | null>(null);

  const max = Math.max(3, ...data.map((d) => d.count));
  const currentHour = new Date().getHours();

  const pts = useMemo<[number, number][]>(
    () =>
      data.map((d, i) => [
        PAD_L + (i / (data.length - 1)) * (W - PAD_L - PAD_R),
        PAD_T + (1 - d.count / max) * (H - PAD_T - PAD_B),
      ]),
    [data, max],
  );

  if (data.length < 2) {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-label="Awaiting chart data">
        <text
          x={W / 2}
          y={H / 2}
          textAnchor="middle"
          fontSize="10"
          fill="rgba(139,145,173,0.7)"
          fontFamily="JetBrains Mono, monospace"
        >
          AWAITING TELEMETRY…
        </text>
      </svg>
    );
  }

  const line = smoothPath(pts);
  const area = `${line} L ${pts[pts.length - 1][0]} ${H - PAD_B} L ${pts[0][0]} ${H - PAD_B} Z`;

  const nowX = PAD_L + (currentHour / (data.length - 1)) * (W - PAD_L - PAD_R);

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      onMouseMove={(e) => {
        const rect = ref.current?.getBoundingClientRect();
        if (!rect) return;
        const x = ((e.clientX - rect.left) / rect.width) * W;
        const i = Math.round(((x - PAD_L) / (W - PAD_L - PAD_R)) * (data.length - 1));
        setHover(Math.max(0, Math.min(data.length - 1, i)));
      }}
      onMouseLeave={() => setHover(null)}
    >
      <defs>
        <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.35" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {[0.25, 0.5, 0.75].map((f) => (
        <line
          key={f}
          x1={PAD_L}
          x2={W - PAD_R}
          y1={PAD_T + f * (H - PAD_T - PAD_B)}
          y2={PAD_T + f * (H - PAD_T - PAD_B)}
          stroke="rgba(255,255,255,0.05)"
          strokeDasharray="3 5"
        />
      ))}

      <path d={area} fill="url(#ag)" />
      <path
        d={line}
        fill="none"
        stroke={accent}
        strokeWidth="2.2"
        strokeLinecap="round"
        style={{ filter: `drop-shadow(0 0 6px ${accent}55)` }}
      />

      {/* current hour marker */}
      <line
        x1={nowX}
        x2={nowX}
        y1={PAD_T - 6}
        y2={H - PAD_B}
        stroke="rgba(255,180,84,0.5)"
        strokeDasharray="2 4"
      />
      <text
        x={nowX}
        y={PAD_T - 9}
        textAnchor="middle"
        fontSize="8"
        fill="#ffb454"
        fontFamily="JetBrains Mono, monospace"
      >
        NOW
      </text>

      {/* hover */}
      {hover !== null && (
        <g>
          <circle cx={pts[hover][0]} cy={pts[hover][1]} r="4" fill={accent} stroke="#0a0b14" strokeWidth="2" />
          <text
            x={Math.max(30, Math.min(W - 44, pts[hover][0]))}
            y={Math.max(14, pts[hover][1] - 12)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight={700}
            fill="#eef0fa"
            fontFamily="JetBrains Mono, monospace"
          >
            {String(data[hover].hour).padStart(2, "0")}:00 · {data[hover].count} reports
          </text>
        </g>
      )}

      {/* x ticks */}
      {TICKS.map(([h, label]) => (
        <text
          key={h}
          x={PAD_L + (h / (data.length - 1)) * (W - PAD_L - PAD_R)}
          y={H - 8}
          textAnchor="middle"
          fontSize="8.5"
          fill="rgba(139,145,173,0.8)"
          fontFamily="JetBrains Mono, monospace"
        >
          {label}
        </text>
      ))}
    </svg>
  );
}
