/** Small formatting helpers shared by client components. */

export function relativeTime(iso: string | Date): string {
  const t = typeof iso === "string" ? new Date(iso) : iso;
  const diff = Date.now() - t.getTime();
  const s = Math.max(0, Math.floor(diff / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return t.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function fmtClock(d: Date, withSeconds = true): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const base = `${p(d.getHours())}:${p(d.getMinutes())}`;
  return withSeconds ? `${base}:${p(d.getSeconds())}` : base;
}

export function fmtDateTime(iso: string | Date): string {
  const t = typeof iso === "string" ? new Date(iso) : iso;
  return `${t.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })} · ${fmtClock(t, false)}`;
}

export function fmtDuration(startIso: string, endIso: string | null): string {
  const a = new Date(startIso).getTime();
  const b = endIso ? new Date(endIso).getTime() : Date.now();
  const mins = Math.max(1, Math.round((b - a) / 60000));
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
