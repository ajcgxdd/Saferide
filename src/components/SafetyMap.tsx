"use client";

import { useEffect, useRef } from "react";
import { CATEGORY_COLORS, HOTSPOTS, RISK_COLORS } from "@/lib/constants";
import { kmToPx, makeProjector, mulberry32 } from "@/lib/geo";
import { relativeTime } from "@/lib/format";
import type { HazardZone, IncidentDTO } from "@/lib/types";

/* ---------------------------------------------------------------------------
 * SafetyMap — a bespoke "tactical city grid" canvas.
 * Procedurally generated streets/blocks anchored to the demo city bounds,
 * with ML hazard zones, incident markers, live position and SOS pulses.
 * ------------------------------------------------------------------------- */

interface MapSos {
  lat: number;
  lng: number;
  active: boolean;
}

interface SafetyMapProps {
  zones?: HazardZone[];
  incidents?: IncidentDTO[];
  position?: { lat: number; lng: number } | null;
  trail?: { lat: number; lng: number }[];
  sosList?: MapSos[];
  showLabels?: boolean;
  interactive?: boolean;
  className?: string;
}

/* ------------------------- Procedural city layout ------------------------- */

type Pt = [number, number];
interface Road {
  pts: Pt[];
  major: boolean;
}
interface CitySpec {
  roads: Road[];
  buildings: { alpha: number; rects: number[][] }[];
}

let CITY_SPEC: CitySpec | null = null;

function generateCity(): CitySpec {
  if (CITY_SPEC) return CITY_SPEC;
  const rand = mulberry32(41);
  const roads: Road[] = [];

  const jitterPath = (pts: Pt[], amt: number): Pt[] =>
    pts.map(([x, y], i) =>
      i === 0 || i === pts.length - 1
        ? [x, y]
        : [x + (rand() - 0.5) * amt, y + (rand() - 0.5) * amt],
    );

  // Vertical avenues
  for (let i = 0; i < 8; i++) {
    const x = 0.06 + (i / 7) * 0.88;
    const major = i % 3 === 1;
    const pts: Pt[] = [];
    for (let s = 0; s <= 7; s++) pts.push([x, -0.02 + (s / 7) * 1.04]);
    roads.push({ pts: jitterPath(pts, 0.03), major });
  }
  // Horizontal streets
  for (let i = 0; i < 7; i++) {
    const y = 0.05 + (i / 6) * 0.9;
    const major = i % 2 === 0;
    const pts: Pt[] = [];
    for (let s = 0; s <= 8; s++) pts.push([-0.02 + (s / 8) * 1.04, y]);
    roads.push({ pts: jitterPath(pts, 0.025), major });
  }
  // Grand diagonals
  roads.push({
    pts: jitterPath(
      Array.from({ length: 8 }, (_, i) => [-0.02 + (i / 7) * 0.72, 1.02 - (i / 7) * 0.75] as Pt),
      0.05,
    ),
    major: true,
  });
  roads.push({
    pts: jitterPath(
      Array.from({ length: 8 }, (_, i) => [0.38 + (i / 7) * 0.66, 0.02 + (i / 7) * 0.62] as Pt),
      0.05,
    ),
    major: true,
  });
  // Ring road
  const ring: Pt[] = [];
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    ring.push([0.52 + Math.cos(a) * 0.4, 0.5 + Math.sin(a) * 0.31]);
  }
  roads.push({ pts: ring, major: true });

  // Building blocks, bucketed by alpha to batch fills
  const buckets = new Map<number, number[][]>();
  for (let i = 0; i < 260; i++) {
    const alpha = 0.03 + Math.floor(rand() * 5) * 0.018;
    const w = 0.006 + rand() * 0.016;
    const h = 0.006 + rand() * 0.014;
    const x = rand() * (1 - w);
    const y = rand() * (1 - h);
    if (!buckets.has(alpha)) buckets.set(alpha, []);
    buckets.get(alpha)!.push([x, y, w, h]);
  }

  CITY_SPEC = {
    roads,
    buildings: [...buckets.entries()].map(([alpha, rects]) => ({
      alpha,
      rects,
    })),
  };
  return CITY_SPEC;
}

/* ------------------------------ Draw helpers ------------------------------ */

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexWithAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/* -------------------------------- Component ------------------------------- */

interface Hit {
  x: number;
  y: number;
  r: number;
  title: string;
  sub: string;
  color: string;
}

export function SafetyMap({
  zones = [],
  incidents = [],
  position = null,
  trail = [],
  sosList = [],
  showLabels = true,
  interactive = true,
  className = "absolute inset-0",
}: SafetyMapProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hitsRef = useRef<Hit[]>([]);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  const redraw = useRef<(() => void) | null>(null);

  // Always-current props for the animation loop
  const dataRef = useRef({ zones, incidents, position, trail, sosList, showLabels, interactive });
  useEffect(() => {
    dataRef.current = { zones, incidents, position, trail, sosList, showLabels, interactive };
    redraw.current?.();
  }, [zones, incidents, position, trail, sosList, showLabels, interactive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const city = generateCity();
    let raf = 0;
    let cssW = 0;
    let cssH = 0;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cssW = Math.max(50, rect.width);
      cssH = Math.max(50, rect.height);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };


    const draw = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const reduced = motion.matches;
      const t = reduced ? 0 : now;
      const { zones, incidents, position, trail, sosList, showLabels, interactive } =
        dataRef.current;
      const project = makeProjector(cssW, cssH);
      hitsRef.current = [];

      /* Base */
      ctx.fillStyle = "#06070e";
      ctx.fillRect(0, 0, cssW, cssH);
      const ambient = ctx.createRadialGradient(cssW * 0.18, 0, 0, cssW * 0.18, 0, cssW * 0.9);
      ambient.addColorStop(0, "rgba(124,108,255,0.10)");
      ambient.addColorStop(1, "rgba(124,108,255,0)");
      ctx.fillStyle = ambient;
      ctx.fillRect(0, 0, cssW, cssH);

      /* Roads */
      for (const road of city.roads) {
        ctx.beginPath();
        road.pts.forEach(([x, y], i) => {
          const px = x * cssW;
          const py = y * cssH;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.strokeStyle = road.major
          ? "rgba(160,170,220,0.10)"
          : "rgba(160,170,220,0.05)";
        ctx.lineWidth = road.major ? 1.4 : 0.8;
        ctx.stroke();
      }

      /* Buildings */
      for (const b of city.buildings) {
        ctx.fillStyle = `rgba(190,200,255,${b.alpha})`;
        for (const [x, y, w, h] of b.rects) {
          ctx.fillRect(x * cssW, y * cssH, w * cssW, h * cssH);
        }
      }

      /* District labels */
      if (showLabels) {
        ctx.font = '500 9px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = "center";
        for (const h of HOTSPOTS) {
          const [x, y] = project(h.lat, h.lng);
          ctx.fillStyle = "rgba(160,168,205,0.45)";
          ctx.fillText(h.name.toUpperCase(), x, y);
          ctx.fillStyle = "rgba(160,168,205,0.5)";
          ctx.fillRect(x - 1.5, y + 4, 3, 3);
        }
        ctx.textAlign = "left";
      }

      /* Hazard zones */
      for (const z of zones) {
        const [cx, cy] = project(z.lat, z.lng);
        const r = Math.max(22, kmToPx(z.radiusKm, cssH));
        const color = RISK_COLORS[z.riskLevel];
        const pulse = reduced ? 0.5 : (t / 2600 + zones.indexOf(z) * 0.23) % 1;

        const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.35);
        glow.addColorStop(0, hexWithAlpha(color, 0.14));
        glow.addColorStop(0.75, hexWithAlpha(color, 0.05));
        glow.addColorStop(1, hexWithAlpha(color, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.35, 0, Math.PI * 2);
        ctx.fill();

        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = hexWithAlpha(color, 0.75);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = hexWithAlpha(color, 0.06 + pulse * 0.02);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();

        // Zone tag
        ctx.font = '600 8.5px "JetBrains Mono", ui-monospace, monospace';
        const tag = `${z.label.toUpperCase()} · ${z.incidentCount}`;
        const tw = ctx.measureText(tag).width;
        ctx.fillStyle = "rgba(8,10,18,0.85)";
        roundRect(ctx, cx - tw / 2 - 7, cy - r - 17, tw + 14, 16, 8);
        ctx.fill();
        ctx.strokeStyle = hexWithAlpha(color, 0.4);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = hexWithAlpha(color, 0.95);
        ctx.textAlign = "center";
        ctx.fillText(tag, cx, cy - r - 6);
        ctx.textAlign = "left";

        hitsRef.current.push({
          x: cx,
          y: cy,
          r,
          title: z.label,
          sub: `${z.incidentCount} reports · ${z.riskLevel} risk · top: ${z.topCategory}`,
          color,
        });
      }

      /* Incident markers */
      const markerColors = CATEGORY_COLORS as Record<string, string>;
      for (const inc of incidents) {
        const [x, y] = project(inc.lat, inc.lng);
        const color = markerColors[inc.category] ?? "#8b91ad";
        ctx.fillStyle = hexWithAlpha(color, 0.22);
        ctx.beginPath();
        ctx.arc(x, y, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hexWithAlpha(color, 0.95);
        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, Math.PI * 2);
        ctx.fill();
        if (interactive) {
          hitsRef.current.push({
            x,
            y,
            r: 11,
            title: inc.category,
            sub: `${inc.area} · ${relativeTime(inc.occurredAt)}`,
            color,
          });
        }
      }

      /* Movement trail */
      if (trail.length > 1) {
        for (let i = 1; i < trail.length; i++) {
          const [x1, y1] = project(trail[i - 1].lat, trail[i - 1].lng);
          const [x2, y2] = project(trail[i].lat, trail[i].lng);
          ctx.strokeStyle = `rgba(90,168,255,${(i / trail.length) * 0.55})`;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
        }
      }

      /* SOS pulses */
      for (const s of sosList) {
        const [x, y] = project(s.lat, s.lng);
        for (let k = 0; k < (s.active ? 3 : 0); k++) {
          const ph = reduced ? 0.4 : (t / 1500 + k / 3) % 1;
          const rr = 8 + ph * 46;
          ctx.strokeStyle = `rgba(255,62,99,${(1 - ph) * 0.55})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, y, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = "#ff3e63";
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.85)";
        ctx.lineWidth = 1.6;
        ctx.stroke();
        if (s.active) {
          ctx.font = '700 8.5px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillStyle = "#ff3e63";
          roundRect(ctx, x + 9, y - 16, 34, 15, 7);
          ctx.fillStyle = "rgba(255,62,99,0.16)";
          ctx.fill();
          ctx.fillStyle = "#ff6b87";
          ctx.textAlign = "center";
          ctx.fillText("SOS", x + 26, y - 5.5);
          ctx.textAlign = "left";
        }
      }

      /* Live position */
      if (position) {
        const [x, y] = project(position.lat, position.lng);
        for (let k = 0; k < 2; k++) {
          const ph = reduced ? 0.35 : (t / 2400 + k / 2) % 1;
          const rr = 8 + ph * 34;
          ctx.strokeStyle = `rgba(90,168,255,${(1 - ph) * 0.6})`;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(x, y, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
        const halo = ctx.createRadialGradient(x, y, 0, x, y, 22);
        halo.addColorStop(0, "rgba(90,168,255,0.45)");
        halo.addColorStop(1, "rgba(90,168,255,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#5aa8ff";
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e8f2ff";
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '600 8.5px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillStyle = "rgba(120,180,255,0.9)";
        ctx.textAlign = "center";
        ctx.fillText("YOU · LIVE", x, y - 13);
        ctx.textAlign = "left";
      }

      /* Radar sweep */
      if (!reduced) {
        const angle = (t / 9000) * Math.PI * 2;
        const cx = cssW * 0.5;
        const cy = cssH * 0.5;
        const R = Math.max(cssW, cssH);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);
        const sweep = ctx.createLinearGradient(0, 0, R, 0);
        sweep.addColorStop(0, "rgba(124,108,255,0)");
        sweep.addColorStop(0.85, "rgba(124,108,255,0.045)");
        sweep.addColorStop(1, "rgba(124,108,255,0.11)");
        ctx.fillStyle = sweep;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, R, -0.14, 0.02);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      /* Vignette */
      const vig = ctx.createRadialGradient(
        cssW / 2,
        cssH / 2,
        cssH * 0.34,
        cssW / 2,
        cssH / 2,
        cssH * 0.96,
      );
      vig.addColorStop(0, "rgba(5,6,12,0)");
      vig.addColorStop(1, "rgba(5,6,12,0.72)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, cssW, cssH);

      /* Cursor tooltip */
      const p = pointerRef.current;
      if (interactive && p) {
        let best: Hit | null = null;
        let bestD = Number.POSITIVE_INFINITY;
        for (const h of hitsRef.current) {
          const d = (h.x - p.x) ** 2 + (h.y - p.y) ** 2;
          if (d < h.r * h.r && d < bestD) {
            bestD = d;
            best = h;
          }
        }
        if (best) {
          ctx.font = '600 10.5px "Inter", sans-serif';
          const tw1 = ctx.measureText(best.title).width;
          ctx.font = '500 9.5px "JetBrains Mono", ui-monospace, monospace';
          const tw2 = ctx.measureText(best.sub).width;
          const bw = Math.max(tw1, tw2) + 26;
          const bx = Math.min(cssW - bw - 8, Math.max(8, p.x + 14));
          const by = Math.max(10, p.y - 52);
          ctx.fillStyle = "rgba(9,11,20,0.94)";
          roundRect(ctx, bx, by, bw, 42, 9);
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = best.color;
          ctx.beginPath();
          ctx.arc(bx + 10, by + 13, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '600 10.5px "Inter", sans-serif';
          ctx.fillStyle = "rgba(238,240,250,0.96)";
          ctx.fillText(best.title, bx + 18, by + 16.5);
          ctx.font = '500 9px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillStyle = "rgba(139,145,173,0.9)";
          ctx.fillText(best.sub, bx + 10, by + 32);
        }
      }

      /* HUD frame */
      ctx.font = '500 8px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = "rgba(139,145,173,0.55)";
      ctx.fillText("GRID 28.50–28.68N · 77.16–77.27E", 12, cssH - 12);
      const liveX = cssW - 64;
      ctx.fillStyle = `rgba(54,219,167,${reduced ? 0.9 : 0.45 + Math.abs(Math.sin(t / 900)) * 0.45})`;
      ctx.beginPath();
      ctx.arc(liveX, cssH - 15, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(139,145,173,0.55)";
      ctx.fillText("LIVE GRID", liveX + 7, cssH - 12);

      if (!reduced) schedule();
    };

    function schedule() {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(draw);
    }

    redraw.current = schedule;
    resize();
    schedule();
    const ro = new ResizeObserver(() => { resize(); schedule(); });
    ro.observe(wrap);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(wrap);
    motion.addEventListener("change", schedule);
    document.addEventListener("visibilitychange", schedule);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      observer.disconnect();
      redraw.current = null;
      motion.removeEventListener("change", schedule);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    redraw.current?.();
  };

  return (
    <div ref={wrapRef} className={`overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        className="absolute inset-0 cursor-crosshair"
        onPointerMove={interactive ? onPointerMove : undefined}
        onPointerLeave={interactive ? () => {
          pointerRef.current = null;
          redraw.current?.();
        } : undefined}
        role="img"
        aria-label={`New Delhi safety map with ${zones.length} hazard zones and ${incidents.length} incident markers`}
      />
    </div>
  );
}
