"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MapPin, X } from "lucide-react";
import {
  CATEGORY_COLORS,
  INCIDENT_CATEGORIES,
  nearestArea,
} from "@/lib/constants";

/* ---------------------------------------------------------------------------
 * ReportIncident — modal form; submissions feed the ML analytics pipeline.
 * ------------------------------------------------------------------------- */

interface Props {
  open: boolean;
  position: { lat: number; lng: number };
  onClose: () => void;
  onSubmit: (payload: {
    category: string;
    description: string;
    lat: number;
    lng: number;
    anonymous: boolean;
  }) => Promise<void>;
}

export function ReportIncident({ open, position, onClose, onSubmit }: Props) {
  const [category, setCategory] = useState<string>(INCIDENT_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDescription("");
      setBusy(false);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    if (open) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.96, y: 10, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 26 }}
            className="glass-deep w-full max-w-md rounded-3xl p-6"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Report an incident"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-display text-[19px] font-bold">
                  Report an incident
                </h2>
                <p className="mt-0.5 text-[12px] text-faint">
                  Every report retrains hazard zones and risk prediction.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-mute transition-colors hover:bg-white/8 hover:text-ink"
                aria-label="Close"
              >
                <X size={16} />
              </button>
            </div>

            <p className="mt-5 mb-2 font-mono text-[9.5px] tracking-[0.18em] text-faint uppercase">
              Category
            </p>
            <div className="grid grid-cols-2 gap-2">
              {INCIDENT_CATEGORIES.map((c) => {
                const color = CATEGORY_COLORS[c];
                const selected = category === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c)}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-[12.5px] font-medium transition-all ${
                      selected
                        ? "bg-white/8 text-ink"
                        : "border-white/8 bg-transparent text-mute hover:bg-white/4"
                    }`}
                    style={selected ? { borderColor: `${color}66` } : undefined}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: color }}
                    />
                    {c}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 mb-2 font-mono text-[9.5px] tracking-[0.18em] text-faint uppercase">
              What happened?
            </p>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={400}
              placeholder="Brief description (optional)…"
              className="w-full resize-none rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-[13px] text-ink placeholder:text-faint focus:border-violet/50 focus:outline-none"
            />

            <div className="mt-3 flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5">
              <span className="flex items-center gap-1.5 text-[12px] text-mute">
                <MapPin size={12} className="text-sky" />
                Detected area ·{" "}
                <span className="font-semibold text-ink">
                  {nearestArea(position.lat, position.lng)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setAnonymous((a) => !a)}
                className="flex cursor-pointer items-center gap-2"
                aria-pressed={anonymous}
              >
                <span className="text-[11px] text-mute">Anonymous</span>
                <span
                  className={`relative h-5 w-9 rounded-full transition-colors ${
                    anonymous ? "bg-violet" : "bg-white/12"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
                      anonymous ? "left-[18px]" : "left-0.5"
                    }`}
                  />
                </span>
              </button>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onSubmit({
                    category,
                    description,
                    lat: position.lat,
                    lng: position.lng,
                    anonymous,
                  });
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
              className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-rose py-3 text-[13.5px] font-bold text-white shadow-[0_12px_32px_-10px_rgba(255,62,99,0.7)] transition-transform hover:scale-[1.015] active:scale-[0.99] disabled:opacity-60"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              Submit report
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
