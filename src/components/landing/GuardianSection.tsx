"use client";

import Link from "next/link";
import { ArrowRight, CheckCheck, Radio, Target, TrendingUp } from "lucide-react";
import { Reveal } from "./Reveal";

/* ---------------------------------------------------------------------------
 * GuardianSection — split pitch for the command center + mini preview UI.
 * ------------------------------------------------------------------------- */

const BULLETS = [
  { icon: Radio, text: "Live SOS inbox syncing every four seconds" },
  { icon: Target, text: "K-Means threat grid with ranked risk zones" },
  { icon: TrendingUp, text: "Hour-of-day trend intelligence and incident mix" },
  { icon: CheckCheck, text: "One-tap accept / resolve — commuter sees it instantly" },
];

export function GuardianSection() {
  return (
    <section id="guardian" className="mx-auto max-w-[1400px] px-4 py-24 lg:px-6">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        {/* Copy */}
        <Reveal>
          <p className="font-mono text-[10px] tracking-[0.3em] text-mint uppercase">
            Guardian command
          </p>
          <h2 className="font-display mt-3 text-[34px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[44px]">
            A command center for the people{" "}
            <span className="text-gradient">watching over.</span>
          </h2>
          <p className="mt-4 max-w-[480px] text-[15px] leading-relaxed text-mute">
            Guardians get the same intelligence the commuter sees — plus a
            live alert inbox, response controls and citywide analytics. Every
            second of the response is measured.
          </p>
          <ul className="mt-7 space-y-3.5">
            {BULLETS.map((b) => (
              <li key={b.text} className="flex items-center gap-3 text-[13.5px] text-mute">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-mint/12 text-mint">
                  <b.icon size={13} />
                </span>
                {b.text}
              </li>
            ))}
          </ul>
          <Link
            href="/guardian"
            className="group mt-8 inline-flex items-center gap-2 rounded-xl border border-mint/40 bg-mint/10 px-6 py-3.5 text-[14px] font-bold text-mint transition-all hover:bg-mint/20"
          >
            Open guardian command
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </Reveal>

        {/* Mini preview */}
        <Reveal delay={0.12}>
          <div
            className="glass-deep relative overflow-hidden rounded-3xl p-5"
            style={{ boxShadow: "0 60px 120px -50px rgba(0,0,0,0.9)" }}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="absolute h-full w-full animate-ping rounded-full bg-rose opacity-60" />
                  <span className="relative h-2 w-2 rounded-full bg-rose" />
                </span>
                <span className="font-display text-[13px] font-bold">Live SOS inbox</span>
              </div>
              <span className="font-mono text-[9px] tracking-wider text-faint">4S SYNC</span>
            </div>

            <div className="space-y-2.5">
              {[
                { name: "Aanya Sharma", area: "KAROL BAGH · 42S", tone: "#ff3e63", live: true },
                { name: "Ishita Rao", area: "LAJPAT NAGAR · 2M", tone: "#ffb454", live: false },
                { name: "Diya Menon", area: "CP OUTER CIRCLE · 6M", tone: "#36dba7", live: false },
              ].map((a, i) => (
                <div
                  key={a.name}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3.5 ${
                    a.live
                      ? "border-rose/40 bg-rose/[0.07]"
                      : "border-white/8 bg-white/[0.03]"
                  }`}
                  style={{ opacity: 1 - i * 0.22 }}
                >
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: a.tone }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-bold text-ink">{a.name}</p>
                    <p className="font-mono text-[9px] text-faint">{a.area}</p>
                  </div>
                  {a.live && (
                    <span className="ml-auto rounded-lg bg-mint px-3 py-1.5 text-[10.5px] font-bold text-emerald-950">
                      Accept
                    </span>
                  )}
                  {!a.live && (
                    <span className="ml-auto font-mono text-[9px] text-faint uppercase">
                      resolved
                    </span>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {[
                ["4.6m", "avg response", "#5aa8ff"],
                ["98%", "resolved", "#36dba7"],
                ["5", "zones live", "#7c6cff"],
              ].map(([v, l, tone]) => (
                <div key={l as string} className="rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2.5 text-center">
                  <p className="font-display text-[17px] font-bold" style={{ color: tone as string }}>
                    {v}
                  </p>
                  <p className="mt-0.5 font-mono text-[8px] tracking-[0.12em] text-faint uppercase">
                    {l}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
