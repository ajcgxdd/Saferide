"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Grid3x3,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  Volume2,
  X,
} from "lucide-react";
import { useInterval, usePrefersReducedMotion } from "@/components/ui/hooks";

/* ---------------------------------------------------------------------------
 * FakeCall — 10-second delayed fake incoming call for quiet de-escalation.
 * ------------------------------------------------------------------------- */

type Phase = "idle" | "arming" | "ringing" | "incall";

const CALLER = { name: "Priya Sharma", tag: "Mom · Mobile", initials: "PS" };

export function FakeCall() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [countdown, setCountdown] = useState(10);
  const [callSecs, setCallSecs] = useState(0);
  const reduced = usePrefersReducedMotion();

  useInterval(
    () => {
      setCountdown((c) => {
        if (c <= 1) {
          setPhase("ringing");
          return 0;
        }
        return c - 1;
      });
    },
    phase === "arming" ? 1000 : null,
  );

  useInterval(
    () => setCallSecs((s) => s + 1),
    phase === "incall" ? 1000 : null,
  );

  useEffect(() => {
    if (phase === "ringing" && "vibrate" in navigator && !reduced) {
      navigator.vibrate?.([400, 200, 400, 200, 400]);
    }
  }, [phase, reduced]);

  const close = () => {
    setPhase("idle");
    setCountdown(10);
    setCallSecs(0);
  };

  const mm = String(Math.floor(callSecs / 60)).padStart(1, "0");
  const ss = String(callSecs % 60).padStart(2, "0");

  return (
    <>
      {/* Trigger card */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center gap-2">
          <PhoneCall size={14} className="text-sky" />
          <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
            Decoy call
          </h3>
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-faint">
          A believable incoming call arrives in 10 seconds — your quiet exit
          from an uncomfortable moment.
        </p>
        {phase === "arming" ? (
          <button
            type="button"
            onClick={close}
            className="group relative mt-3.5 flex w-full cursor-pointer items-center justify-between overflow-hidden rounded-xl border border-sky/30 bg-sky/10 px-3.5 py-2.5"
          >
            <span className="flex items-center gap-2 text-[12.5px] font-semibold text-sky">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-sky opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-sky" />
              </span>
              Incoming in {countdown}s
            </span>
            <span className="flex items-center gap-1 font-mono text-[10px] text-sky/70 uppercase">
              <X size={11} /> cancel
            </span>
            <span
              className="absolute bottom-0 left-0 h-0.5 bg-sky/60 transition-all duration-1000 ease-linear"
              style={{ width: `${((10 - countdown) / 10) * 100}%` }}
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setCountdown(10);
              setPhase("arming");
            }}
            className="mt-3.5 w-full cursor-pointer rounded-xl border border-white/12 bg-white/[0.06] py-2.5 text-[12.5px] font-semibold text-ink transition-all hover:border-sky/40 hover:bg-sky/10 hover:text-sky"
          >
            Arm fake call
          </button>
        )}
      </div>

      {/* Full-screen call overlay */}
      <AnimatePresence>
        {(phase === "ringing" || phase === "incall") && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 backdrop-blur-md"
            role="dialog"
            aria-label="Incoming call"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.94, y: 20, opacity: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className="relative flex h-[600px] w-[330px] flex-col items-center overflow-hidden rounded-[44px] border border-white/15 px-6 py-10"
              style={{
                background:
                  "linear-gradient(175deg, #171a30 0%, #0a0b18 45%, #12060f 100%)",
                boxShadow: "0 60px 120px -30px rgba(0,0,0,0.9)",
              }}
            >
              <div className="noise pointer-events-none absolute inset-0 rounded-[44px]" />
              <div
                className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full"
                style={{
                  background:
                    "radial-gradient(circle, rgba(124,108,255,0.28), transparent 65%)",
                }}
              />

              <p className="font-mono text-[10px] tracking-[0.3em] text-mute uppercase">
                {phase === "ringing" ? "incoming call" : "saferide decoy"}
              </p>

              {/* Avatar */}
              <motion.div
                animate={
                  phase === "ringing" && !reduced
                    ? { x: [0, -5, 5, -3, 3, 0] }
                    : { x: 0 }
                }
                transition={{ repeat: Infinity, duration: 0.55 }}
                className="mt-8 flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/20 font-display text-[26px] font-bold text-ink"
                style={{
                  background:
                    "linear-gradient(140deg, rgba(124,108,255,0.5), rgba(255,62,99,0.4))",
                  boxShadow: "0 18px 50px -12px rgba(124,108,255,0.5)",
                }}
              >
                {CALLER.initials}
              </motion.div>

              <h2 className="font-display mt-5 text-[24px] font-bold">
                {CALLER.name}
              </h2>
              <p className="mt-1 text-[13px] text-mute">{CALLER.tag}</p>

              {phase === "incall" && (
                <p className="mt-3 font-mono text-[15px] text-mint tabular-nums">
                  {mm}:{ss}
                </p>
              )}

              {/* waveform */}
              <div className="mt-6 flex h-8 items-center gap-1">
                {Array.from({ length: 21 }).map((_, i) => (
                  <motion.span
                    key={i}
                    className="w-1 rounded-full"
                    style={{
                      background:
                        phase === "incall" ? "#36dba7" : "rgba(124,108,255,0.8)",
                    }}
                    animate={
                      reduced
                        ? { height: 10 }
                        : {
                            height: [6, 6 + Math.abs(Math.sin(i * 1.3)) * 22, 6],
                          }
                    }
                    transition={{
                      repeat: Infinity,
                      duration: 0.9,
                      delay: i * 0.045,
                      ease: "easeInOut",
                    }}
                  />
                ))}
              </div>

              <div className="flex-1" />

              {phase === "ringing" ? (
                <div className="flex w-full items-center justify-between px-4 pb-2">
                  <div className="flex flex-col items-center gap-2">
                    <button
                      type="button"
                      onClick={close}
                      className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-rose text-white shadow-[0_10px_30px_-6px_rgba(255,62,99,0.7)] transition-transform hover:scale-105 active:scale-95"
                      aria-label="Decline call"
                    >
                      <PhoneOff size={22} />
                    </button>
                    <span className="text-[10px] text-mute">Decline</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <motion.button
                      type="button"
                      onClick={() => setPhase("incall")}
                      className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-mint text-emerald-950 shadow-[0_10px_30px_-6px_rgba(54,219,167,0.6)]"
                      aria-label="Answer call"
                      animate={reduced ? {} : { scale: [1, 1.12, 1] }}
                      transition={{ repeat: Infinity, duration: 1.2 }}
                    >
                      <Phone size={22} />
                    </motion.button>
                    <span className="text-[10px] text-mute">Answer</span>
                  </div>
                </div>
              ) : (
                <div className="w-full pb-1">
                  <div className="mb-5 grid grid-cols-3 gap-4 px-6">
                    {[
                      { icon: MicOff, label: "mute" },
                      { icon: Grid3x3, label: "keypad" },
                      { icon: Volume2, label: "speaker" },
                    ].map((a) => (
                      <div key={a.label} className="flex flex-col items-center gap-1.5">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/8 text-ink/80">
                          <a.icon size={18} />
                        </div>
                        <span className="text-[10px] text-mute">{a.label}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={close}
                      className="flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-rose text-white shadow-[0_10px_30px_-6px_rgba(255,62,99,0.7)] transition-transform hover:scale-105 active:scale-95"
                      aria-label="End call"
                    >
                      <PhoneOff size={22} />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
