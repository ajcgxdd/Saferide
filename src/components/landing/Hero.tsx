"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useInView } from "framer-motion";
import { ArrowRight, MapPin, Radar, ShieldCheck, Siren } from "lucide-react";
import { SafetyMap } from "@/components/SafetyMap";
import { fetchIncidents, fetchZones } from "@/lib/client-api";
import { HOTSPOTS } from "@/lib/constants";
import type { HazardZone, IncidentDTO } from "@/lib/types";

/* ---------------------------------------------------------------------------
 * Hero — opening statement + live safety grid theater.
 * ------------------------------------------------------------------------- */

function CountUp({
  value,
  suffix = "",
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [display, setDisplay] = useState("0");

  useEffect(() => {
    if (!inView) return;
    const start = performance.now();
    let raf = 0;
    const tick = (n: number) => {
      const p = Math.min(1, (n - start) / 1400);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay((value * eased).toFixed(decimals));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, decimals]);

  return (
    <span ref={ref} className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}

export function Hero() {
  const [zones, setZones] = useState<HazardZone[]>([]);
  const [incidents, setIncidents] = useState<IncidentDTO[]>([]);

  useEffect(() => {
    fetchZones()
      .then(setZones)
      .catch(() => {});
    fetchIncidents(50)
      .then(setIncidents)
      .catch(() => {});
  }, []);

  return (
    <section className="grid-bg noise relative overflow-hidden">
      {/* ambient glows */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[560px] w-[900px] -translate-x-1/2"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(124,108,255,0.16), transparent 62%)",
        }}
      />
      <div
        className="pointer-events-none absolute top-[420px] -left-40 h-[480px] w-[480px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,62,99,0.09), transparent 65%)",
        }}
      />

      <div className="relative mx-auto grid max-w-[1400px] gap-12 px-4 pt-36 pb-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8 lg:px-6 lg:pt-40 lg:pb-28">
        {/* Copy */}
        <div>
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute h-full w-full animate-ping rounded-full bg-mint opacity-60" />
              <span className="relative h-2 w-2 rounded-full bg-mint" />
            </span>
            <span className="font-mono text-[10px] tracking-[0.22em] text-mute uppercase">
              Live safety intelligence · New Delhi grid
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="font-display mt-6 text-[42px] leading-[1.02] font-bold tracking-[-0.03em] sm:text-[58px] lg:text-[68px]"
          >
            The city after dark,
            <br />
            <span className="text-gradient">finally on her side.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="mt-6 max-w-[520px] text-[16px] leading-relaxed text-mute"
          >
            SafeRide fuses one-tap SOS, a live guardian network and machine
            learning — K-Means hazard zones plus logistic-regression risk
            scoring — into a single safety layer for every journey home.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Link
              href="/dashboard"
              className="group flex items-center gap-2 rounded-xl px-6 py-3.5 text-[14px] font-bold text-white transition-transform hover:scale-[1.03] active:scale-[0.98]"
              style={{
                background: "linear-gradient(120deg,#7c6cff,#ff3e63)",
                boxShadow: "0 18px 44px -14px rgba(255,62,99,0.55)",
              }}
            >
              Launch commuter console
              <ArrowRight
                size={15}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </Link>
            <Link
              href="/guardian"
              className="glass card-hover rounded-xl px-6 py-3.5 text-[14px] font-bold text-ink"
            >
              Guardian command
            </Link>
          </motion.div>

          {/* live counters */}
          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
            className="mt-12 grid max-w-[520px] grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-4"
          >
            {[
              { v: 167, suffix: "", label: "incidents analyzed", d: 0 },
              { v: 5, suffix: "", label: "hazard zones live", d: 0 },
              { v: 4.6, suffix: "m", label: "avg SOS response", d: 1 },
              { v: 98, suffix: "%", label: "alerts resolved", d: 0 },
            ].map((s) => (
              <div key={s.label}>
                <dt className="sr-only">{s.label}</dt>
                <dd className="font-display text-[26px] font-bold tabular-nums">
                  <CountUp value={s.v} suffix={s.suffix} decimals={s.d} />
                </dd>
                <dd className="mt-1 font-mono text-[8.5px] tracking-[0.18em] text-faint uppercase">
                  {s.label}
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* Map theater */}
        <motion.div
          initial={{ opacity: 0, y: 40, rotate: -1 }}
          animate={{ opacity: 1, y: 0, rotate: -1.5 }}
          transition={{ duration: 1, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <div
            className="glass-deep relative h-[380px] overflow-hidden rounded-3xl sm:h-[460px]"
            style={{ boxShadow: "0 60px 120px -40px rgba(0,0,0,0.85)" }}
          >
            <SafetyMap
              zones={zones}
              incidents={incidents}
              position={{ lat: HOTSPOTS[0].lat, lng: HOTSPOTS[0].lng }}
              sosList={[{ lat: HOTSPOTS[1].lat, lng: HOTSPOTS[1].lng, active: true }]}
            />
            <div className="pointer-events-none absolute top-4 left-4">
              <span className="glass-deep rounded-lg px-2.5 py-1.5 font-mono text-[9px] tracking-[0.16em] text-mute uppercase">
                Threat grid · live
              </span>
            </div>
          </div>

          {/* floating telemetry chips */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7, duration: 0.6 }}
            className="glass-deep animate-float-slow absolute -top-5 -right-3 flex items-center gap-2.5 rounded-2xl px-4 py-3 sm:-right-6"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-rose/15 text-rose">
              <Siren size={15} />
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink">SOS active</p>
              <p className="flex items-center gap-1 font-mono text-[9px] text-faint">
                <MapPin size={9} /> Khan Market · 34s ago
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.85, duration: 0.6 }}
            className="glass-deep animate-float-slow absolute -bottom-5 left-6 flex items-center gap-2.5 rounded-2xl px-4 py-3 [animation-delay:1.4s]"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet/15 text-violet">
              <Radar size={15} />
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink">
                Tonight&apos;s risk · <span className="text-amber">68%</span>
              </p>
              <p className="font-mono text-[9px] text-faint">
                LOGREG · HR 22 · KHAN MARKET
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1, duration: 0.6 }}
            className="glass-deep animate-float-slow absolute top-1/2 -left-4 hidden items-center gap-2 rounded-2xl px-4 py-3 [animation-delay:2.6s] md:flex lg:-left-8"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-mint/15 text-mint">
              <ShieldCheck size={15} />
            </span>
            <div>
              <p className="text-[12px] font-bold text-ink">Guardian en route</p>
              <p className="font-mono text-[9px] text-faint">ETA 4.2 MIN · D-4</p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
