"use client";

import { Terminal } from "lucide-react";
import { Reveal } from "./Reveal";

/* ---------------------------------------------------------------------------
 * ApiSection — live REST surface of the platform.
 * ------------------------------------------------------------------------- */

const ENDPOINTS: { m: string; path: string; desc: string; tone: string }[] = [
  { m: "GET", path: "/api/analytics/hazard-zones", desc: "K-Means clustered hazard zones with risk levels", tone: "#36dba7" },
  { m: "GET", path: "/api/analytics/incident-probability", desc: "Predicted incident probability (?lat &lng &hour)", tone: "#36dba7" },
  { m: "GET", path: "/api/incidents", desc: "Latest incident reports on the grid", tone: "#36dba7" },
  { m: "POST", path: "/api/incidents", desc: "File a report — retrains the pipeline", tone: "#7c6cff" },
  { m: "GET", path: "/api/rides", desc: "Trip history with linked incidents", tone: "#36dba7" },
  { m: "POST", path: "/api/rides", desc: "Start a tracked ride", tone: "#7c6cff" },
  { m: "PATCH", path: "/api/rides/:id", desc: "Stream live GPS / end the ride", tone: "#ffb454" },
  { m: "POST", path: "/api/sos", desc: "Trigger an SOS broadcast", tone: "#7c6cff" },
  { m: "PATCH", path: "/api/sos/:id", desc: "Guardian accept / decline / resolve", tone: "#ffb454" },
  { m: "GET", path: "/api/stats", desc: "Aggregate safety metrics for consoles", tone: "#36dba7" },
];

export function ApiSection() {
  return (
    <section id="api" className="relative border-t border-white/6 bg-white/[0.014]">
      <div className="mx-auto max-w-[1400px] px-4 py-24 lg:px-6">
        <Reveal>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet/15 text-violet">
              <Terminal size={16} />
            </span>
            <p className="font-mono text-[10px] tracking-[0.3em] text-violet uppercase">
              REST API
            </p>
          </div>
          <h2 className="font-display mt-3 max-w-[620px] text-[34px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[44px]">
            Every capability, <span className="text-gradient">one clean surface.</span>
          </h2>
          <p className="mt-4 max-w-[540px] text-[15px] leading-relaxed text-mute">
            The full DRF surface, re-implemented as typed Next.js route handlers
            backed by PostgreSQL — ready for mobile clients and integrations.
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="glass mt-10 overflow-hidden rounded-3xl">
            <div className="flex items-center gap-2 border-b border-white/6 bg-white/[0.02] px-5 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-rose/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-amber/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-mint/70" />
              <span className="ml-3 font-mono text-[10px] tracking-wider text-faint">
                saferide · api surface
              </span>
            </div>
            <div className="divide-y divide-white/5">
              {ENDPOINTS.map((e) => (
                <div
                  key={e.m + e.path}
                  className="group flex items-center gap-4 px-5 py-3 transition-colors hover:bg-white/[0.025]"
                >
                  <span
                    className="w-14 shrink-0 rounded-md px-2 py-1 text-center font-mono text-[10px] font-bold"
                    style={{ color: e.tone, background: `${e.tone}1a` }}
                  >
                    {e.m}
                  </span>
                  <code className="shrink-0 font-mono text-[12px] text-ink">
                    {e.path}
                  </code>
                  <span className="ml-auto hidden text-right text-[12px] text-faint group-hover:text-mute sm:block">
                    {e.desc}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
