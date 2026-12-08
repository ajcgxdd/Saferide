"use client";

import { useRef, type ReactNode, type MouseEvent } from "react";
import {
  ArrowRight,
  BellRing,
  Crosshair,
  History,
  PhoneCall,
  Route,
  Siren,
  Users,
} from "lucide-react";
import { Reveal } from "./Reveal";

/* ---------------------------------------------------------------------------
 * Bento — feature mosaic with cursor-tracking spotlight cards.
 * ------------------------------------------------------------------------- */

function SpotlightCard({
  children,
  className = "",
  tint = "124,108,255",
}: {
  children: ReactNode;
  className?: string;
  tint?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={`glass card-hover group relative overflow-hidden rounded-3xl p-6 ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={{
          background: `radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgba(${tint},0.13), transparent 68%)`,
        }}
      />
      {children}
    </div>
  );
}

function CardTitle({ icon: Icon, title, tone }: { icon: typeof Siren; title: string; tone: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="flex h-8 w-8 items-center justify-center rounded-lg"
        style={{ background: `${tone}1c`, color: tone }}
      >
        <Icon size={14} />
      </span>
      <h3 className="font-display text-[15px] font-bold tracking-tight">{title}</h3>
    </div>
  );
}

export function Bento() {
  return (
    <section id="platform" className="relative mx-auto max-w-[1400px] px-4 py-24 lg:px-6">
      <Reveal>
        <p className="font-mono text-[10px] tracking-[0.3em] text-violet uppercase">
          The platform
        </p>
        <h2 className="font-display mt-3 max-w-[640px] text-[34px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[44px]">
          Everything between her and the street,{" "}
          <span className="text-gradient">engineered.</span>
        </h2>
      </Reveal>

      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {/* SOS — feature card */}
        <Reveal delay={0.05} className="lg:row-span-2">
          <SpotlightCard className="flex h-full min-h-[380px] flex-col" tint="255,62,99">
            <CardTitle icon={Siren} title="Hold for SOS" tone="#ff3e63" />
            <p className="mt-3 text-[13px] leading-relaxed text-mute">
              Hold for 1.4 seconds to share your displayed location with the demo
              guardian console. Follow the alert status from either console.
            </p>
            {/* mini SOS visual */}
            <div className="relative mx-auto mt-auto mb-4 flex h-[180px] w-[180px] items-center justify-center pt-6">
              <div className="animate-pulse-ring absolute inset-6 rounded-full border-2 border-rose/30" />
              <div
                className="animate-pulse-ring absolute inset-2 rounded-full border border-rose/20"
                style={{ animationDelay: "0.8s" }}
              />
              <div
                className="flex h-[110px] w-[110px] flex-col items-center justify-center rounded-full border border-rose/50 text-rose"
                style={{
                  background:
                    "radial-gradient(circle at 50% 32%, rgba(255,62,99,0.30), rgba(255,62,99,0.06) 70%)",
                  boxShadow: "0 0 40px -8px rgba(255,62,99,0.5)",
                }}
              >
                <Siren size={24} />
                <span className="font-display mt-1 text-[11px] font-bold tracking-[0.2em]">
                  SOS
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["Guardian inbox", "Alert location", "Response timeline"].map((t) => (
                <span
                  key={t}
                  className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[8.5px] tracking-wider text-mute uppercase"
                >
                  <BellRing size={9} className="text-rose" /> {t}
                </span>
              ))}
            </div>
          </SpotlightCard>
        </Reveal>

        {/* Hazard zones */}
        <Reveal delay={0.1} className="lg:col-span-2">
          <SpotlightCard className="h-full min-h-[240px]" tint="124,108,255">
            <div className="flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="max-w-[340px]">
                <CardTitle icon={Crosshair} title="Hazard zone intelligence" tone="#7c6cff" />
                <p className="mt-3 text-[13px] leading-relaxed text-mute">
                  K-Means clustering continuously distils historical incident
                  coordinates into ranked High / Medium / Low risk zones —
                  rendered as glowing threat circles on every console.
                </p>
                <a
                  href="#analytics"
                  className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-bold text-violet transition-colors hover:text-ink"
                >
                  See the pipeline <ArrowRight size={13} />
                </a>
              </div>
              {/* mini zone visual */}
              <svg viewBox="0 0 220 150" className="h-[150px] w-full max-w-[240px] shrink-0">
                <defs>
                  <radialGradient id="zg1">
                    <stop offset="0%" stopColor="#ff3e63" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#ff3e63" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="zg2">
                    <stop offset="0%" stopColor="#ffb454" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="#ffb454" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="zg3">
                    <stop offset="0%" stopColor="#36dba7" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#36dba7" stopOpacity="0" />
                  </radialGradient>
                </defs>
                {Array.from({ length: 5 }).map((_, i) => (
                  <line key={`h${i}`} x1="0" x2="220" y1={15 + i * 30} y2={15 + i * 30} stroke="rgba(160,170,220,0.10)" />
                ))}
                {Array.from({ length: 7 }).map((_, i) => (
                  <line key={`v${i}`} y1="0" y2="150" x1={12 + i * 33} x2={12 + i * 33} stroke="rgba(160,170,220,0.08)" />
                ))}
                <circle cx="70" cy="62" r="46" fill="url(#zg1)" />
                <circle cx="70" cy="62" r="30" fill="none" stroke="#ff3e63" strokeOpacity="0.7" strokeDasharray="4 4" />
                <circle cx="165" cy="42" r="36" fill="url(#zg2)" />
                <circle cx="165" cy="42" r="22" fill="none" stroke="#ffb454" strokeOpacity="0.7" strokeDasharray="4 4" />
                <circle cx="140" cy="118" r="30" fill="url(#zg3)" />
                <circle cx="140" cy="118" r="17" fill="none" stroke="#36dba7" strokeOpacity="0.7" strokeDasharray="4 4" />
                <text x="70" y="24" textAnchor="middle" fontSize="7.5" fill="#ff8ba0" fontFamily="JetBrains Mono, monospace">ZONE α · HIGH</text>
                <text x="165" y="12" textAnchor="middle" fontSize="7.5" fill="#ffcf95" fontFamily="JetBrains Mono, monospace">ZONE β · MED</text>
              </svg>
            </div>
          </SpotlightCard>
        </Reveal>

        {/* Decoy call */}
        <Reveal delay={0.14}>
          <SpotlightCard className="h-full min-h-[240px]" tint="90,168,255">
            <CardTitle icon={PhoneCall} title="Decoy call" tone="#5aa8ff" />
            <p className="mt-3 text-[13px] leading-relaxed text-mute">
              A convincing incoming call arrives ten seconds after you arm it —
              enough to step out of any uncomfortable moment, quietly.
            </p>
            <div className="mt-5 flex items-end justify-center gap-1">
              {Array.from({ length: 17 }).map((_, i) => (
                <span
                  key={i}
                  className="animate-blink w-1.5 rounded-full bg-sky/70"
                  style={{
                    height: `${8 + Math.abs(Math.sin(i * 1.2)) * 26}px`,
                    animationDelay: `${i * 0.09}s`,
                  }}
                />
              ))}
            </div>
            <p className="mt-4 text-center font-mono text-[9px] tracking-[0.2em] text-faint uppercase">
              Priya Sharma · incoming in 10s
            </p>
          </SpotlightCard>
        </Reveal>

        {/* Guardian network */}
        <Reveal delay={0.18}>
          <SpotlightCard className="h-full min-h-[240px]" tint="54,219,167">
            <CardTitle icon={Users} title="Guardian network" tone="#36dba7" />
            <p className="mt-3 text-[13px] leading-relaxed text-mute">
              Trained responders watch a live SOC inbox. One tap accepts the
              alert and updates its status in the commuter console.
            </p>
            <div className="mt-5 flex items-center gap-3 rounded-xl border border-mint/25 bg-mint/[0.06] px-3.5 py-3">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute h-full w-full animate-ping rounded-full bg-rose opacity-60" />
                <span className="relative h-2.5 w-2.5 rounded-full bg-rose" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-bold text-ink">Aanya Sharma</p>
                <p className="font-mono text-[9px] text-faint">KAROL BAGH · 42S</p>
              </div>
              <span className="ml-auto rounded-lg bg-mint px-3 py-1.5 text-[10.5px] font-bold text-emerald-950">
                Accept
              </span>
            </div>
          </SpotlightCard>
        </Reveal>

        {/* Trip history */}
        <Reveal delay={0.22}>
          <SpotlightCard className="h-full min-h-[240px]" tint="255,180,84">
            <CardTitle icon={History} title="Trip history & reports" tone="#ffb454" />
            <p className="mt-3 text-[13px] leading-relaxed text-mute">
              Every ride is logged with route, vehicle and duration — and every
              report filed retrains the analytics pipeline.
            </p>
            <div className="mt-5 space-y-1.5">
              {[
                ["CP", "Saket", "clean", "#36dba7"],
                ["Khan Market", "Karol Bagh", "1 report", "#ffb454"],
              ].map(([a, b, tag, tone]) => (
                <div
                  key={`${a}-${b}`}
                  className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2 text-[11.5px]"
                >
                  <Route size={11} className="text-faint" />
                  <span className="truncate text-mute">
                    {a} → {b}
                  </span>
                  <span
                    className="ml-auto rounded-full px-1.5 py-0.5 font-mono text-[8.5px] font-bold"
                    style={{ color: tone as string, background: `${tone}1a` }}
                  >
                    {tag}
                  </span>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </Reveal>
      </div>
    </section>
  );
}
