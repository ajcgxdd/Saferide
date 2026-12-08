"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  CheckCheck,
  Loader2,
  ShieldCheck,
  Siren,
  X,
} from "lucide-react";
import type { SosAlertDTO } from "@/lib/types";
import { relativeTime } from "@/lib/format";

/* ---------------------------------------------------------------------------
 * AlertsQueue — live SOS inbox with guardian actions.
 * ------------------------------------------------------------------------- */

interface Props {
  feed: "loading" | "ready" | "offline";
  alerts: SosAlertDTO[];
  onAction: (id: string, status: string) => Promise<void>;
}

const STATUS_STYLES: Record<string, { label: string; cls: string }> = {
  pending: { label: "PENDING", cls: "text-rose bg-rose/12 border-rose/35" },
  accepted: { label: "ACCEPTED", cls: "text-amber bg-amber/12 border-amber/35" },
  resolved: { label: "RESOLVED", cls: "text-mint bg-mint/10 border-mint/30" },
  declined: { label: "DECLINED", cls: "text-mute bg-white/6 border-white/15" },
  cancelled: { label: "CANCELLED", cls: "text-mute bg-white/6 border-white/15" },
};

function AlertCard({
  alert,
  live,
  onAction,
}: {
  alert: SosAlertDTO;
  live: boolean;
  onAction: Props["onAction"];
}) {
  const [busy, setBusy] = useState<string | null>(null);
  const style = STATUS_STYLES[alert.status] ?? STATUS_STYLES.pending;

  const act = async (status: string) => {
    setBusy(status);
    try {
      await onAction(alert.id, status);
    } finally {
      setBusy(null);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -14, scale: 0.98 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -14, scale: 0.97 }}
      transition={{ type: "spring", stiffness: 320, damping: 28 }}
      className={`rounded-xl border p-3.5 ${
        live
          ? "border-rose/40 bg-rose/[0.07] shadow-[0_0_36px_-12px_rgba(255,62,99,0.5)]"
          : "border-white/8 bg-white/[0.03]"
      }`}
    >
      <div className="flex items-center gap-2">
        {live ? (
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute h-full w-full animate-ping rounded-full bg-rose opacity-60" />
            <span className="relative h-2.5 w-2.5 rounded-full bg-rose" />
          </span>
        ) : (
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-white/15" />
        )}
        <p className="truncate text-[13px] font-bold text-ink">
          {alert.commuterName}
        </p>
        <span
          className={`ml-auto shrink-0 rounded-full border px-2 py-0.5 font-mono text-[8.5px] font-bold tracking-wider ${style.cls}`}
        >
          {style.label}
        </span>
      </div>
      <p className="mt-1.5 truncate font-mono text-[10px] tracking-wide text-mute">
        {alert.area} · {alert.lat.toFixed(4)}, {alert.lng.toFixed(4)}
      </p>
      <div className="mt-1 flex items-center justify-between">
        <span className="font-mono text-[10px] text-faint">
          {relativeTime(alert.createdAt)}
        </span>
        {alert.guardianName && (
          <span className="truncate font-mono text-[9.5px] text-faint">
            → {alert.guardianName}
          </span>
        )}
      </div>

      {alert.status === "pending" && (
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => act("accepted")}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-mint py-2 text-[11.5px] font-bold text-emerald-950 transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-60"
          >
            {busy === "accepted" ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
            Accept
          </button>
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => act("declined")}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/15 px-4 py-2 text-[11.5px] font-bold text-mute transition-colors hover:bg-white/8 disabled:opacity-60"
          >
            {busy === "declined" ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
            Decline
          </button>
        </div>
      )}
      {alert.status === "accepted" && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => act("resolved")}
          className="mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-mint/40 bg-mint/10 py-2 text-[11.5px] font-bold text-mint transition-colors hover:bg-mint/20 disabled:opacity-60"
        >
          {busy === "resolved" ? <Loader2 size={12} className="animate-spin" /> : <CheckCheck size={12} />}
          Mark resolved
        </button>
      )}
    </motion.div>
  );
}

export function AlertsQueue({ alerts, onAction, feed }: Props) {
  const live = alerts.filter((a) => a.status === "pending" || a.status === "accepted");
  const history = alerts
    .filter((a) => a.status !== "pending" && a.status !== "accepted")
    .slice(0, 5);

  return (
    <div className="glass flex h-full flex-col rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Siren size={14} className="text-rose" />
          <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
            Live SOS inbox
          </h3>
        </div>
        {live.length > 0 && (
          <span className="animate-blink rounded-full bg-rose px-2 py-0.5 font-mono text-[9px] font-bold text-white">
            {live.length} ACTIVE
          </span>
        )}
      </div>

      <div className="mt-4 flex-1 space-y-2.5 overflow-y-auto pr-1">
        <AnimatePresence mode="popLayout">
          {live.map((a) => (
            <AlertCard key={a.id} alert={a} live onAction={onAction} />
          ))}
        </AnimatePresence>

        {feed !== "ready" && (
          <p role="status" className="rounded-xl border border-white/15 p-4 text-sm text-mute">
            {feed === "loading" ? "Loading alerts…" : "Alert updates unavailable. Retrying automatically."}
          </p>
        )}
        {feed === "ready" && live.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-mint/25 bg-mint/[0.04] px-4 py-8 text-center"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mint/12 text-mint">
              <ShieldCheck size={20} />
            </span>
            <p className="text-[13px] font-semibold text-mint">All quiet</p>
            <p className="max-w-[210px] text-[11px] leading-relaxed text-faint">
              The inbox checks for new demo alerts every four seconds.
            </p>
          </motion.div>
        )}

        {history.length > 0 && (
          <>
            <p className="pt-3 pb-1 font-mono text-[9px] tracking-[0.18em] text-faint uppercase">
              Recent history
            </p>
            <AnimatePresence mode="popLayout">
              {history.map((a) => (
                <AlertCard key={a.id} alert={a} live={false} onAction={onAction} />
              ))}
            </AnimatePresence>
          </>
        )}
      </div>
    </div>
  );
}
