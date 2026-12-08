"use client";

import { motion } from "framer-motion";
import { Radar } from "lucide-react";
import type { ProbabilityDTO } from "@/lib/types";

/* ---------------------------------------------------------------------------
 * RiskGauge — live incident-probability readout (logistic regression).
 * ------------------------------------------------------------------------- */

const LEVEL_STYLES: Record<string, { color: string; track: string }> = {
  High: { color: "#ff3e63", track: "rgba(255,62,99,0.14)" },
  Medium: { color: "#ffb454", track: "rgba(255,180,84,0.14)" },
  Low: { color: "#36dba7", track: "rgba(54,219,167,0.14)" },
};

export function RiskGauge({ prob, loading }: { prob: ProbabilityDTO | null; loading: boolean }) {
  const value = prob?.probability ?? null;
  const level = prob?.riskLevel ?? "Low";
  const styles = LEVEL_STYLES[level] ?? LEVEL_STYLES.Low;

  const R = 74;
  const CX = 90;
  const CY = 88;
  const arcLen = Math.PI * R;
  const frac = value === null ? 0 : value / 100;

  return (
    <div className="glass rounded-2xl p-5">
      <div className="mb-1 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radar size={14} className="text-violet" />
          <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
            Incident probability
          </h3>
        </div>
        <span
          className="rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold tracking-wider uppercase"
          style={{ color: styles.color, background: styles.track }}
        >
          {level} risk
        </span>
      </div>

      <div className="relative mx-auto -mb-1 w-[180px]">
        <svg viewBox="0 0 180 100" className="w-full">
          {[0, 25, 50, 75, 100].map((tv) => {
            const a = Math.PI - (tv / 100) * Math.PI;
            const x1 = CX + Math.cos(a) * (R - 9);
            const y1 = CY - Math.sin(a) * (R - 9);
            const x2 = CX + Math.cos(a) * (R - 14);
            const y2 = CY - Math.sin(a) * (R - 14);
            return (
              <line
                key={tv}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            );
          })}
          {/* Track */}
          <path
            d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="11"
            strokeLinecap="round"
          />
          {/* Fill */}
          <motion.path
            d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
            fill="none"
            stroke={styles.color}
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={arcLen}
            initial={false}
            animate={{ strokeDashoffset: arcLen * (1 - frac) }}
            transition={{ type: "spring", stiffness: 60, damping: 16 }}
            style={{ filter: `drop-shadow(0 0 10px ${styles.track})` }}
          />
        </svg>
        <div className="absolute inset-x-0 bottom-1 text-center">
          {loading && value === null ? (
            <div className="mx-auto h-8 w-16 animate-pulse rounded-md bg-white/10" />
          ) : (
            <div
              className="font-display text-[34px] leading-none font-bold tabular-nums"
              style={{ color: styles.color }}
            >
              {value?.toFixed(1)}
              <span className="text-[16px]">%</span>
            </div>
          )}
        </div>
      </div>

      <p className="mt-2 text-center font-mono text-[9.5px] tracking-wider text-faint uppercase">
        {prob ? (
          <>
            model logreg · {prob.trainedOn} samples ·{" "}
            {String(prob.hour).padStart(2, "0")}:00 hrs
          </>
        ) : (
          "awaiting telemetry"
        )}
      </p>
    </div>
  );
}
