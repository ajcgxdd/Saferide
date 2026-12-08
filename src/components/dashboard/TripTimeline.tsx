"use client";

import {
  ArrowRight,
  BadgeAlert,
  BusFront,
  CarTaxiFront,
  CircleStop,
  Loader2,
  PersonStanding,
  Play,
  Route,
} from "lucide-react";
import type { RideDTO } from "@/lib/types";
import { fmtDateTime, fmtDuration } from "@/lib/format";
import { useNow } from "@/components/ui/hooks";

/* ---------------------------------------------------------------------------
 * TripTimeline — ride history with linked incidents + live ride control.
 * ------------------------------------------------------------------------- */

const VEHICLE_ICONS: Record<string, typeof CarTaxiFront> = {
  Cab: CarTaxiFront,
  Auto: BusFront,
  Metro: BusFront,
  Walk: PersonStanding,
};

interface Props {
  rides: RideDTO[];
  activeRide: RideDTO | null;
  busy: boolean;
  onStartDemo: () => Promise<void>;
  onEndRide: () => Promise<void>;
}

export function TripTimeline({ rides, activeRide, busy, onStartDemo, onEndRide }: Props) {
  const now = useNow(1000);
  const history = rides.filter((r) => r.status === "completed").slice(0, 6);

  return (
    <div className="glass flex h-full flex-col rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Route size={14} className="text-sky" />
          <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
            Trip history
          </h3>
        </div>
        {activeRide ? (
          <button
            type="button"
            disabled={busy}
            onClick={onEndRide}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-rose/35 bg-rose/10 px-3 py-1.5 text-[11.5px] font-bold text-rose transition-colors hover:bg-rose/20 disabled:opacity-60"
          >
            {busy ? <Loader2 size={12} className="animate-spin" /> : <CircleStop size={12} />}
            End ride
          </button>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={onStartDemo}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-mint/35 bg-mint/10 px-3 py-1.5 text-[11.5px] font-bold text-mint transition-colors hover:bg-mint/20 disabled:opacity-60"
          >
            {busy ? <Loader2 size={12} className="animate-spin" /> : <Play size={12} />}
            Start demo ride
          </button>
        )}
      </div>

      {activeRide && (
        <div className="mt-4 rounded-xl border border-mint/30 bg-mint/[0.07] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute h-full w-full animate-ping rounded-full bg-mint opacity-60" />
              <span className="relative h-2 w-2 rounded-full bg-mint" />
            </span>
            <p className="font-display text-[13px] font-bold text-mint">
              LIVE RIDE — GPS syncing
            </p>
            <span className="ml-auto font-mono text-[11px] text-mint/80 tabular-nums">
              {fmtDuration(activeRide.startedAt, now.toISOString())}
            </span>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[12px] text-mute">
            {activeRide.startLocation}
            <ArrowRight size={11} className="text-faint" />
            {activeRide.endLocation}
            <span className="ml-auto font-mono text-[10px] text-faint">
              {activeRide.vehicleType} · {activeRide.vehicleNumber}
            </span>
          </p>
        </div>
      )}

      <div className="mt-4 flex-1 space-y-1 overflow-y-auto pr-1">
        {history.map((r) => {
          const VIcon = VEHICLE_ICONS[r.vehicleType] ?? CarTaxiFront;
          return (
            <div
              key={r.id}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-white/[0.035]"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/8 bg-white/[0.04] text-mute">
                <VIcon size={13} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-[13px] font-medium text-ink">
                  {r.startLocation}
                  <ArrowRight size={11} className="shrink-0 text-faint" />
                  {r.endLocation}
                </p>
                <p className="font-mono text-[9.5px] tracking-wide text-faint">
                  {fmtDateTime(r.startedAt)} · {fmtDuration(r.startedAt, r.endedAt)} ·{" "}
                  {r.vehicleNumber}
                </p>
              </div>
              {r.incidentCount > 0 ? (
                <span className="flex items-center gap-1 rounded-full bg-rose/12 px-2 py-0.5 text-[10px] font-semibold text-rose">
                  <BadgeAlert size={10} /> {r.incidentCount}
                </span>
              ) : (
                <span className="rounded-full bg-mint/10 px-2 py-0.5 text-[10px] font-semibold text-mint">
                  clean
                </span>
              )}
            </div>
          );
        })}
        {history.length === 0 && (
          <p className="rounded-xl border border-dashed border-white/12 px-3 py-6 text-center text-[12px] text-faint">
            No completed rides yet — start a demo ride to see live tracking.
          </p>
        )}
      </div>
    </div>
  );
}
