"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Contact,
  Crosshair,
  Gauge,
  Layers,
  Timer,
} from "lucide-react";
import { SafetyMap } from "@/components/SafetyMap";
import { LogoWordmark } from "@/components/ui/Logo";
import { useInterval } from "@/components/ui/hooks";
import { useToast } from "@/components/ui/Toaster";
import {
  endRide as apiEndRide,
  fetchContacts,
  fetchIncidents,
  fetchProbability,
  fetchRides,
  fetchSos,
  fetchStats,
  fetchZones,
  patchSos,
  pingRideLocation,
  reportIncident,
  seedDemoData,
  startRide as apiStartRide,
  triggerSos as apiTriggerSos,
  addContact,
  removeContact,
} from "@/lib/client-api";
import { HOTSPOTS, RISK_COLORS } from "@/lib/constants";
import { inBounds } from "@/lib/geo";
import { LiveClock } from "@/components/ui/LiveClock";
import type {
  ContactDTO,
  HazardZone,
  IncidentDTO,
  ProbabilityDTO,
  RideDTO,
  SosAlertDTO,
  StatsDTO,
} from "@/lib/types";
import { SosControl } from "./SosControl";
import { RiskGauge } from "./RiskGauge";
import { FakeCall } from "./FakeCall";
import { ContactsPanel } from "./ContactsPanel";
import { TripTimeline } from "./TripTimeline";
import { IncidentFeed } from "./IncidentFeed";
import { ReportIncident } from "./ReportIncident";

/* ---------------------------------------------------------------------------
 * DashboardShell — commuter safety console.
 * Live map · SOS lifecycle · risk gauge · fake call · trips · reports.
 * ------------------------------------------------------------------------- */

interface SimRide {
  rideId: string;
  path: { lat: number; lng: number }[];
  idx: number;
}

function Kpi({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Gauge;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="glass card-hover flex items-center gap-3.5 rounded-2xl px-4.5 py-4">
      <span
        className="flex h-10 w-10 items-center justify-center rounded-xl"
        style={{ background: `${tone}1c`, color: tone }}
      >
        <Icon size={17} />
      </span>
      <div className="min-w-0">
        <p className="font-display truncate text-[19px] leading-tight font-bold tabular-nums">
          {value}
        </p>
        <p className="font-mono text-[9px] tracking-[0.14em] text-faint uppercase">
          {label}
        </p>
      </div>
    </div>
  );
}

export function DashboardShell() {
  const toast = useToast();

  const [zones, setZones] = useState<HazardZone[]>([]);
  const [incidents, setIncidents] = useState<IncidentDTO[]>([]);
  const [rides, setRides] = useState<RideDTO[]>([]);
  const [contacts, setContacts] = useState<ContactDTO[]>([]);
  const [stats, setStats] = useState<StatsDTO | null>(null);
  const [prob, setProb] = useState<ProbabilityDTO | null>(null);
  const [sosOffline, setSosOffline] = useState(false);
  const [activeSos, setActiveSos] = useState<SosAlertDTO | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [rideBusy, setRideBusy] = useState(false);
  const [gpsMode, setGpsMode] = useState<"live" | "simulated">("simulated");

  const [position, setPosition] = useState<{ lat: number; lng: number }>({
    lat: HOTSPOTS[0].lat + 0.002,
    lng: HOTSPOTS[0].lng - 0.001,
  });
  const [trail, setTrail] = useState<{ lat: number; lng: number }[]>([]);
  const simRef = useRef<SimRide | null>(null);
  const posRef = useRef(position);
  posRef.current = position;

  const activeRide = rides.find((r) => r.status === "active") ?? null;

  /* ------------------------------ Data loaders ----------------------------- */

  const refreshIncidentsZones = useCallback(async () => {
    try {
      const [z, i] = await Promise.all([fetchZones(), fetchIncidents(90)]);
      setZones(z);
      setIncidents(i);
    } catch {
      /* tables may not be seeded yet — surfaces stay quiet */
    }
  }, []);

  const refreshSos = useCallback(async () => {
    try {
      const rows = await fetchSos(true);
      setActiveSos(rows[0] ?? null);
      setSosOffline(false);
    } catch {
      setSosOffline(true);
    }
  }, []);

  const refreshRides = useCallback(async () => {
    try {
      setRides(await fetchRides());
    } catch {
      /* noop */
    }
  }, []);

  const refreshContacts = useCallback(async () => {
    try {
      setContacts(await fetchContacts());
    } catch {
      /* noop */
    }
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      setStats(await fetchStats());
    } catch {
      /* noop */
    }
  }, []);

  const refreshProbability = useCallback(async () => {
    try {
      const p = posRef.current;
      setProb(await fetchProbability(p.lat, p.lng, new Date().getHours()));
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    const initialiseConsole = async () => {
      try {
        await seedDemoData();
      } catch {
        // The existing API requests will surface a useful, non-blocking state
        // if the database has not been configured yet.
      }
      refreshIncidentsZones();
      refreshSos();
      refreshRides();
      refreshContacts();
      refreshStats();
      refreshProbability();
    };

    void initialiseConsole();

    // Try real GPS; fall back to simulated grid position.
    if (typeof navigator !== "undefined" && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (fix) => {
          if (inBounds(fix.coords.latitude, fix.coords.longitude)) {
            setPosition({ lat: fix.coords.latitude, lng: fix.coords.longitude });
            setGpsMode("live");
          }
        },
        () => {},
        { timeout: 4000, maximumAge: 60_000 },
      );
    }
  }, [
    refreshIncidentsZones,
    refreshSos,
    refreshRides,
    refreshContacts,
    refreshStats,
    refreshProbability,
  ]);

  useInterval(refreshSos, 4000);
  useInterval(refreshIncidentsZones, 45_000);
  useInterval(refreshRides, 20_000);
  useInterval(refreshStats, 30_000);
  useInterval(refreshProbability, 20_000);

  // If the ride ended server-side, drop the simulator.
  useEffect(() => {
    if (simRef.current && !rides.some((r) => r.id === simRef.current?.rideId && r.status === "active")) {
      simRef.current = null;
    }
  }, [rides]);

  // Ride simulation — advances along the planned path and syncs GPS.
  useInterval(
    () => {
      const sim = simRef.current;
      if (!sim) return;
      sim.idx += 1;
      const pt = sim.path[Math.min(sim.idx, sim.path.length - 1)];
      const next = {
        lat: pt.lat + (Math.random() - 0.5) * 0.0006,
        lng: pt.lng + (Math.random() - 0.5) * 0.0006,
      };
      setPosition(next);
      setTrail((t) => [...t.slice(-70), next]);
      pingRideLocation(sim.rideId, next.lat, next.lng).catch(() => {});
      if (sim.idx >= sim.path.length - 1) {
        const id = sim.rideId;
        simRef.current = null;
        apiEndRide(id)
          .then(refreshRides)
          .then(() => toast("success", "Ride completed — safe arrival logged"))
          .catch(() => {});
      }
    },
    simRef.current ? 2600 : null,
  );

  /* -------------------------------- Actions -------------------------------- */

  const handleTriggerSos = async () => {
    try {
      const sos = await apiTriggerSos(posRef.current.lat, posRef.current.lng);
      setActiveSos(sos);
      toast("success", "Demo SOS recorded in the guardian inbox");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not trigger SOS");
    }
  };

  const handleStandDown = async () => {
    if (!activeSos) return;
    try {
      await patchSos(activeSos.id, "cancelled");
      setActiveSos(null);
      toast("success", "Alert cancelled — glad you're safe");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Failed to cancel");
    }
  };

  const handleStartRide = async () => {
    setRideBusy(true);
    try {
      const routeIdx = rides.length % 3;
      const pairs: [number, number][] = [
        [0, 7],
        [1, 4],
        [3, 2],
      ];
      const [a, b] = pairs[routeIdx];
      const from = HOTSPOTS[a];
      const to = HOTSPOTS[b];
      const plate = `DL ${1 + (rides.length % 8)}RT ${1000 + Math.floor(Math.random() * 8999)}`;
      const res = await apiStartRide({
        startLocation: from.name,
        endLocation: to.name,
        vehicleType: "Cab",
        vehicleNumber: plate,
        startLat: from.lat,
        startLng: from.lng,
        endLat: to.lat,
        endLng: to.lng,
      });
      // Precompute a gently curved path between the two districts.
      const steps = 26;
      const path = Array.from({ length: steps }, (_, i) => {
        const f = i / (steps - 1);
        const bend = Math.sin(f * Math.PI) * 0.008;
        return {
          lat: from.lat + (to.lat - from.lat) * f + bend * 0.6,
          lng: from.lng + (to.lng - from.lng) * f - bend,
        };
      });
      simRef.current = { rideId: res.id, path, idx: 0 };
      setPosition(path[0]);
      setTrail([path[0]]);
      await refreshRides();
      toast("success", `Ride started — ${from.name} to ${to.name}. Live GPS syncing.`);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not start ride");
    } finally {
      setRideBusy(false);
    }
  };

  const handleEndRide = async () => {
    if (!activeRide) return;
    setRideBusy(true);
    try {
      simRef.current = null;
      await apiEndRide(activeRide.id);
      await refreshRides();
      toast("success", "Ride ended — marked completed");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not end ride");
    } finally {
      setRideBusy(false);
    }
  };

  const riskChip = prob
    ? { color: RISK_COLORS[prob.riskLevel], label: `${prob.riskLevel} · ${prob.probability.toFixed(0)}%` }
    : null;

  return (
    <div className="min-h-screen bg-base">
      {/* --------------------------------- Header -------------------------------- */}
      <header className="sticky top-0 z-50 border-b border-white/6 bg-base/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1560px] items-center gap-4 px-4 py-3 lg:px-6">
          <Link href="/" aria-label="SafeRide home">
            <LogoWordmark size={30} />
          </Link>
          <span className="hidden rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] tracking-[0.18em] text-mute uppercase md:block">
            Commuter console
          </span>

          <div className="ml-auto flex items-center gap-2.5">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] tracking-wider uppercase sm:flex ${
                gpsMode === "live"
                  ? "border-mint/30 bg-mint/10 text-mint"
                  : "border-white/10 bg-white/[0.04] text-faint"
              }`}
            >
              <Crosshair size={10} />
              GPS {gpsMode}
            </span>
            {riskChip && (
              <span
                className="hidden items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9px] tracking-wider uppercase lg:flex"
                style={{
                  color: riskChip.color,
                  borderColor: `${riskChip.color}55`,
                  background: `${riskChip.color}14`,
                }}
              >
                <Activity size={10} />
                {riskChip.label}
              </span>
            )}
            <span className="hidden font-mono text-[12px] text-mute tabular-nums md:block">
              <LiveClock />
            </span>
            <Link
              href="/guardian"
              className="rounded-lg border border-violet/35 bg-violet/10 px-3 py-1.5 text-[11.5px] font-bold text-violet transition-colors hover:bg-violet/20"
            >
              Guardian view
            </Link>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-white"
              style={{ background: "linear-gradient(135deg,#7c6cff,#ff3e63)" }}
              title="Aanya Sharma (demo)"
            >
              AS
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1560px] px-4 pt-5 pb-12 lg:px-6">
        {/* KPI strip */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi
            icon={Gauge}
            tone="#ffb454"
            label="Reports · 24h"
            value={stats ? String(stats.counts.incidents24h) : "—"}
          />
          <Kpi
            icon={Layers}
            tone="#7c6cff"
            label="Live hazard zones"
            value={zones.length ? String(zones.length) : "—"}
          />
          <Kpi
            icon={Timer}
            tone="#36dba7"
            label="Avg SOS update"
            value={stats ? `${stats.counts.avgResponseMins} min` : "—"}
          />
          <Kpi
            icon={Contact}
            tone="#5aa8ff"
            label="Guardian network"
            value="Demo"
          />
        </section>

        {/* Main grid */}
        <section className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[310px_minmax(0,1fr)_330px]">
          {/* Left column */}
          <div className="order-1 flex flex-col gap-4">
            {sosOffline && <p role="status" className="rounded-xl border border-amber/40 p-3 text-sm text-amber">SOS updates unavailable. Retrying automatically.</p>}
            <SosControl
              active={activeSos}
              contactCount={contacts.length}
              onTrigger={handleTriggerSos}
              onStandDown={handleStandDown}
            />
            <FakeCall />
          </div>

          {/* Map */}
          <div className="order-2">
            <div className="glass relative h-[440px] overflow-hidden rounded-2xl xl:h-full xl:min-h-[560px]">
              <SafetyMap
                zones={zones}
                incidents={incidents.slice(0, 40)}
                position={position}
                trail={trail}
                sosList={
                  activeSos
                    ? [{ lat: activeSos.lat, lng: activeSos.lng, active: true }]
                    : []
                }
              />
              {/* overlay chrome */}
              <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-1.5">
                <span className="glass-deep w-fit rounded-lg px-2.5 py-1.5 font-mono text-[9px] tracking-[0.16em] text-mute uppercase">
                  Live city grid · New Delhi
                </span>
                <span className="glass-deep w-fit rounded-lg px-2.5 py-1 font-mono text-[8.5px] tracking-wider text-faint">
                  K-MEANS CLUSTERS · LOGREG RISK
                </span>
              </div>
              <div className="glass-deep pointer-events-none absolute right-4 bottom-14 flex sm:bottom-4 items-center gap-2 rounded-lg px-2.5 py-1.5 font-mono text-[9px] tracking-wider text-mute">
                {position.lat.toFixed(4)}°N · {position.lng.toFixed(4)}°E
              </div>
              <div className="pointer-events-none absolute bottom-4 left-4 flex flex-wrap gap-2">
                {(["High", "Medium", "Low"] as const).map((r) => (
                  <span
                    key={r}
                    className="glass-deep flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[9px] text-mute"
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: RISK_COLORS[r] }}
                    />
                    {r}
                  </span>
                ))}
                <span className="glass-deep flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-[9px] text-mute">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky" />
                  You
                </span>
              </div>
            </div>
          </div>

          {/* Right column */}
          <div className="order-3 flex flex-col gap-4 xl:order-3">
            <RiskGauge prob={prob} loading={prob === null} />
            <ContactsPanel
              contacts={contacts}
              onAdd={async (c) => {
                try {
                  await addContact(c);
                  await refreshContacts();
                  toast("success", `${c.name} added to your trusted circle`);
                } catch (err) {
                  toast("error", err instanceof Error ? err.message : "Could not add");
                }
              }}
              onRemove={async (id) => {
                try {
                  await removeContact(id);
                  await refreshContacts();
                  toast("info", "Contact removed");
                } catch (err) {
                  toast("error", err instanceof Error ? err.message : "Could not remove");
                }
              }}
            />
          </div>
        </section>

        {/* Bottom row */}
        <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1.1fr_1fr]">
          <div className="h-[380px]">
            <TripTimeline
              rides={rides}
              activeRide={activeRide}
              busy={rideBusy}
              onStartDemo={handleStartRide}
              onEndRide={handleEndRide}
            />
          </div>
          <div className="h-[380px]">
            <IncidentFeed incidents={incidents} onReport={() => setReportOpen(true)} />
          </div>
        </section>

        <p className="mt-8 text-center font-mono text-[9px] tracking-[0.2em] text-faint uppercase">
          Saferide demo environment · seeded analytics dataset · single-tenant mode
        </p>
      </main>

      <ReportIncident
        open={reportOpen}
        position={position}
        onClose={() => setReportOpen(false)}
        onSubmit={async (payload) => {
          try {
            await reportIncident(payload);
            await refreshIncidentsZones();
            refreshProbability();
            toast("success", "Incident logged — analytics pipeline updated");
          } catch (err) {
            toast("error", err instanceof Error ? err.message : "Submit failed");
          }
        }}
      />
    </div>
  );
}
