const ITEMS = [
  "One-tap SOS",
  "Live GPS grid",
  "K-Means hazard zones",
  "LogReg risk scoring",
  "Guardian network",
  "Decoy call",
  "Trip history",
  "REST API",
];

/** Infinite capability ticker between hero and feature sections. */
export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="relative overflow-hidden border-y border-white/6 bg-white/[0.015] py-4">
      <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
        {row.map((item, i) => (
          <span
            key={i}
            className="flex items-center gap-8 font-mono text-[11px] tracking-[0.24em] text-mute uppercase"
          >
            {item}
            <span className="inline-block h-1.5 w-1.5 rotate-45 bg-gradient-to-br from-violet to-rose" />
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-base to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-28 bg-gradient-to-l from-base to-transparent" />
    </div>
  );
}
