"use client";

import { BrainCircuit, Network, Workflow } from "lucide-react";
import { Reveal } from "./Reveal";

/* ---------------------------------------------------------------------------
 * Pipeline — the 3-stage ML analytics story (cluster → predict → respond).
 * ------------------------------------------------------------------------- */

const STEPS = [
  {
    n: "01",
    icon: Network,
    tone: "#7c6cff",
    title: "Cluster",
    sub: "K-Means · geo clustering",
    copy: "Historical incident coordinates are partitioned into five clusters with k-means++ initialisation, then ranked into High / Medium / Low threat rings.",
    code: "zones = identify_hazard_zones(n_clusters=5)",
    out: '→ [{ "label": "Zone Alpha", "risk": "High", "pts": 41 }, …]',
  },
  {
    n: "02",
    icon: BrainCircuit,
    tone: "#ff3e63",
    title: "Predict",
    sub: "Logistic regression · live scoring",
    copy: "A binary classifier trained on hour-of-day + lat/lng returns a real-time incident probability for the commuter's exact position and time.",
    code: "predict_probability(hour=22, lat=28.61, lng=77.21)",
    out: "→ 73.5  # % chance of incident",
  },
  {
    n: "03",
    icon: Workflow,
    tone: "#36dba7",
    title: "Respond",
    sub: "Guardian network · 4s sync",
    copy: "Zones light up on every console while the guardian network works a live SOS inbox — accept, respond, resolve — against a ticking clock.",
    code: 'PATCH /api/sos/:id  { "status": "accepted" }',
    out: '→ 200  { "eta": "4.2 min" }',
  },
];

export function Pipeline() {
  return (
    <section
      id="analytics"
      className="relative border-y border-white/6 bg-white/[0.014]"
    >
      <div className="mx-auto max-w-[1400px] px-4 py-24 lg:px-6">
        <Reveal>
          <p className="font-mono text-[10px] tracking-[0.3em] text-violet uppercase">
            The analytics pipeline
          </p>
          <h2 className="font-display mt-3 max-w-[680px] text-[34px] leading-[1.05] font-bold tracking-[-0.02em] sm:text-[44px]">
            Machine learning that reads{" "}
            <span className="text-gradient">the streets.</span>
          </h2>
          <p className="mt-4 max-w-[560px] text-[15px] leading-relaxed text-mute">
            The original scikit-learn service, ported one-to-one into the
            SafeRide API. Models train once, cache, and serve live scores to
            both consoles.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.08}>
              <div className="glass card-hover group relative flex h-full flex-col rounded-3xl p-6">
                <div className="flex items-center justify-between">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ background: `${s.tone}1c`, color: s.tone }}
                  >
                    <s.icon size={17} />
                  </span>
                  <span className="font-display text-[34px] font-bold text-white/8 transition-colors group-hover:text-white/16">
                    {s.n}
                  </span>
                </div>
                <h3 className="font-display mt-4 text-[20px] font-bold">{s.title}</h3>
                <p className="mt-0.5 font-mono text-[9.5px] tracking-[0.16em] uppercase" style={{ color: s.tone }}>
                  {s.sub}
                </p>
                <p className="mt-3 flex-1 text-[13px] leading-relaxed text-mute">
                  {s.copy}
                </p>
                <div className="mt-5 rounded-xl border border-white/8 bg-black/40 px-3.5 py-3">
                  <p className="font-mono text-[10.5px] break-all text-sky">
                    <span className="text-faint">$ </span>
                    {s.code}
                  </p>
                  <p className="mt-1.5 font-mono text-[10px] break-all text-mint/80">
                    {s.out}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
