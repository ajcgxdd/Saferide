"use client";

import { Flag, MapPin, Plus } from "lucide-react";
import { CATEGORY_COLORS } from "@/lib/constants";
import { relativeTime } from "@/lib/format";
import type { IncidentDTO } from "@/lib/types";

/* ---------------------------------------------------------------------------
 * IncidentFeed — latest community reports around the grid.
 * ------------------------------------------------------------------------- */

interface Props {
  incidents: IncidentDTO[];
  onReport: () => void;
}

export function IncidentFeed({ incidents, onReport }: Props) {
  return (
    <div className="glass flex h-full flex-col rounded-2xl p-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flag size={14} className="text-amber" />
          <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
            Incident feed
          </h3>
        </div>
        <button
          type="button"
          onClick={onReport}
          className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber/35 bg-amber/10 px-3 py-1.5 text-[11.5px] font-bold text-amber transition-colors hover:bg-amber/20"
        >
          <Plus size={12} /> Report
        </button>
      </div>

      <div className="mt-4 flex-1 space-y-1 overflow-y-auto pr-1">
        {incidents.slice(0, 8).map((inc) => {
          const color = CATEGORY_COLORS[inc.category] ?? "#8b91ad";
          return (
            <div
              key={inc.id}
              className="rounded-xl px-3 py-2.5 transition-colors hover:bg-white/[0.035]"
            >
              <div className="flex items-center gap-2">
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ color, background: `${color}1f` }}
                >
                  {inc.category}
                </span>
                <span className="flex items-center gap-1 truncate font-mono text-[9.5px] text-faint">
                  <MapPin size={9} /> {inc.area}
                </span>
                <span className="ml-auto shrink-0 font-mono text-[9.5px] text-faint">
                  {relativeTime(inc.occurredAt)}
                </span>
              </div>
              {inc.description && (
                <p className="mt-1 truncate pl-0.5 text-[12px] text-mute">
                  {inc.description}
                </p>
              )}
            </div>
          );
        })}
        {incidents.length === 0 && (
          <p className="rounded-xl border border-dashed border-white/12 px-3 py-6 text-center text-[12px] text-faint">
            No reports on the grid yet.
          </p>
        )}
      </div>
    </div>
  );
}
