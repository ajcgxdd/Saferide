"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { BellRing, CheckCheck, Loader2, MapPin, ShieldCheck, Siren } from "lucide-react";
import type { SosAlertDTO } from "@/lib/types";
import { useNow } from "@/components/ui/hooks";
import { relativeTime } from "@/lib/format";

/* ---------------------------------------------------------------------------
 * SosControl — hold-to-activate emergency trigger + live alert lifecycle.
 * ------------------------------------------------------------------------- */

const HOLD_MS = 1400;

interface Props {
  active: SosAlertDTO | null;
  contactCount: number;
  onTrigger: () => Promise<void>;
  onStandDown: () => Promise<void>;
}

function HoldButton({
  onTrigger,
  disabled,
}: {
  onTrigger: () => Promise<void>;
  disabled: boolean;
}) {
  const [progress, setProgress] = useState(0);
  const [firing, setFiring] = useState(false);
  const rafRef = useRef(0);
  const startRef = useRef(0);
  const holding = useRef(false);

  const stop = () => {
    cancelAnimationFrame(rafRef.current);
    holding.current = false;
    setProgress(0);
  };

  const begin = () => {
    if (disabled || firing || holding.current) return;
    holding.current = true;
    startRef.current = performance.now();
    const step = (n: number) => {
      const p = Math.min(1, (n - startRef.current) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        holding.current = false;
        setFiring(true);
        onTrigger().finally(() => {
          setFiring(false);
          setProgress(0);
        });
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const R = 84;
  const C = 2 * Math.PI * R;

  return (
    <div className="relative mx-auto h-[190px] w-[190px] touch-none select-none">
      {/* ambient pulses */}
      <div className="absolute inset-4 rounded-full border border-rose/25" />
      <div className="animate-pulse-ring absolute inset-8 rounded-full border-2 border-rose/30" />
      {/* progress ring */}
      <svg viewBox="0 0 190 190" className="absolute inset-0 -rotate-90">
        <circle
          cx="95"
          cy="95"
          r={R}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="5"
        />
        <circle
          cx="95"
          cy="95"
          r={R}
          fill="none"
          stroke="#ff3e63"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - progress)}
          style={{ filter: "drop-shadow(0 0 8px rgba(255,62,99,0.6))" }}
        />
      </svg>
      <button
        type="button"
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) begin();
          }
        }}
        onKeyUp={(event) => {
          if (event.key === " " || event.key === "Enter") stop();
        }}
        onBlur={stop}
        onPointerCancel={stop}
        onPointerDown={(event) => {
          if (event.isPrimary && event.button === 0) begin();
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onContextMenu={(e) => e.preventDefault()}
        disabled={disabled}
        className="group absolute inset-[26px] flex cursor-pointer flex-col items-center justify-center rounded-full border border-rose/50 text-rose transition-transform duration-150 active:scale-[0.94] disabled:opacity-50"
        style={{
          background:
            "radial-gradient(circle at 50% 32%, rgba(255,62,99,0.28), rgba(255,62,99,0.08) 62%, rgba(255,62,99,0.03))",
          boxShadow: "0 0 44px -8px rgba(255,62,99,0.45), inset 0 0 26px rgba(255,62,99,0.12)",
        }}
        aria-label="Hold Space, Enter, or the button for 1.4 seconds to raise a demo SOS"
      >
        {firing ? (
          <Loader2 size={30} className="animate-spin" />
        ) : (
          <Siren size={30} className={progress > 0 ? "animate-shake" : ""} />
        )}
        <span className="font-display mt-1.5 text-[15px] font-bold tracking-[0.22em]">SOS</span>
        <span className="mt-0.5 font-mono text-[8.5px] tracking-[0.2em] text-rose/70 uppercase">
          {progress > 0 ? "hold…" : "hold 1.4s"}
        </span>
      </button>
    </div>
  );
}

export function SosControl({ active, contactCount, onTrigger, onStandDown }: Props) {
  const now = useNow(1000);
  const [busy, setBusy] = useState(false);

  const steps = [
    { label: "Alert recorded in guardian inbox", done: true, icon: BellRing },
    {
      label: active?.guardianName ? `Assigned — ${active.guardianName}` : "Assigning guardian…",
      done: active?.status === "accepted" || active?.status === "resolved",
      icon: ShieldCheck,
    },
    {
      label: active?.status === "resolved" ? "Resolved & closed" : "Awaiting resolution",
      done: active?.status === "resolved",
      icon: CheckCheck,
    },
  ];

  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
          Emergency trigger
        </h3>
        <span className="font-mono text-[9px] tracking-wider text-faint uppercase">
          {contactCount} contacts linked
        </span>
      </div>

      {active ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4"
        >
          <div className="flex items-center gap-2.5 rounded-xl border border-rose/40 bg-rose/10 px-3.5 py-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose opacity-60" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[13px] font-bold tracking-wide text-rose">
                SOS LIVE — {active.status.toUpperCase()}
              </p>
              <p className="flex items-center gap-1 truncate text-[11px] text-mute">
                <MapPin size={10} className="shrink-0" />
                {active.area} · since {relativeTime(active.createdAt)}
              </p>
            </div>
            <span className="ml-auto font-mono text-[10px] text-rose/80 tabular-nums">
              {Math.max(
                0,
                Math.floor(
                  (now.getTime() - new Date(active.createdAt).getTime()) / 1000,
                ),
              )}
              s
            </span>
          </div>

          {/* lifecycle timeline */}
          <div className="mt-4 space-y-0">
            {steps.map((s, i) => (
              <div key={s.label} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                      s.done
                        ? "border-mint/50 bg-mint/15 text-mint"
                        : "border-white/15 bg-white/5 text-faint"
                    }`}
                  >
                    <s.icon size={11} />
                  </div>
                  {i < steps.length - 1 && (
                    <div
                      className={`h-5 w-px ${steps[i + 1].done ? "bg-mint/40" : "bg-white/10"}`}
                    />
                  )}
                </div>
                <p
                  className={`pt-1 text-[12px] ${s.done ? "text-ink" : "text-faint"}`}
                >
                  {s.label}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await onStandDown();
              setBusy(false);
            }}
            className="mt-4 w-full cursor-pointer rounded-xl border border-white/12 bg-white/5 py-2.5 text-[12.5px] font-semibold text-mute transition-colors hover:border-mint/40 hover:text-mint disabled:opacity-50"
          >
            I&apos;m safe — stand down
          </button>
        </motion.div>
      ) : (
        <>
          <div className="py-4">
            <HoldButton onTrigger={onTrigger} disabled={false} />
          </div>
          <p className="text-center text-[11px] leading-relaxed text-faint">
            Hold for 1.4 seconds to share the displayed location in the demo guardian inbox.
            No calls or text messages are sent.
          </p>
        </>
      )}
    </div>
  );
}
