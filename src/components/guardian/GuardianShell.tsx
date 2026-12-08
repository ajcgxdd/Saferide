"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Radar,
  Siren,
  Target,
  Timer,
  TrendingUp,
} from "lucide-react";
import { SafetyMap } from "@/components/SafetyMap";
import { LogoWordmark } from "@/components/ui/Logo";
import { useInterval } from "@/components/ui/hooks";
import { useToast } from "@/components/ui/Toaster";
import { AreaChart } from "@/components/charts/AreaChart";
import { DonutChart } from "@/components/charts/DonutChart";
import {
  fetchIncidents,
  fetchSos,
  fetchStats,
  fetchZones,
  patchSos,
  seedDemoData,
} from "@/lib/client-api";
import { RISK_COLORS } from "@/lib/constants";
import { LiveClock } from "@/components/ui/LiveClock";
import type {
  HazardZone,
  IncidentDTO,
  SosAlertDTO,
  StatsDTO,
} from "@/lib/types";
import { AlertsQueue } from "./AlertsQueue";

/* ---------------------------------------------------------------------------
 * GuardianShell — guardian command center: SOS inbox, hazard grid, analytics.
 * ------------------------------------------------------------------------- */

function StatTile({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="glass card-hover rounded-2xl p-4">
      <span
        className="flex h-9 w-9 items-center justify-center rounded-lg"
        style={{ background: `${tone}1c`, color: tone }}
      >
        <Icon size={15} />
      </span>
      <p className="font-display mt-2.5 text-[21px] leading-none font-bold tabular-nums">
        {value}
      </p>
      <p className="mt-1 truncate font-mono text-[8.5px] tracking-[0.15em] text-faint uppercase">
        {label}
      </p>
    </div>
  );
}

export function GuardianShell() {
  const toast = useToast();
  const [feed, setFeed] = useState<"loading" | "ready" | "offline">("loading");
  const [alerts, setAlerts] = useState<SosAlertDTO[]>([]);
  const [zones, setZones] = useState<HazardZone[]>([]);
  const [incidents, setIncidents] = useState<IncidentDTO[]>([]);
  const [stats, setStats] = useState<StatsDTO | null>(null);

  const refreshAlerts = useCallback(async () => {
    try {
      setAlerts(await fetchSos());
      setFeed("ready");
    } catch {
      setFeed("offline");
    }
  }, []);

  const refreshAnalytics = useCallback(async () => {
    try {
      const [z, i, s] = await Promise.all([fetchZones(), fetchIncidents(90), fetchStats()]);
      setZones(z);
      setIncidents(i);
      setStats(s);
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    const initialiseConsole = async () => {
      try {
        await seedDemoData();
      } catch {
        // The ordinary data fetches still run, so configuration errors never
        // prevent the command center from rendering.
      }
      refreshAlerts();
      refreshAnalytics();
    };

    void initialiseConsole();
  }, [refreshAlerts, refreshAnalytics]);

  useInterval(refreshAlerts, 4000);
  useInterval(refreshAnalytics, 30_000);

  const handleAction = async (id: string, status: string) => {
    try {
      await patchSos(id, status);
      await refreshAlerts();
      await refreshAnalytics();
      const msg =
        status === "accepted"
          ? "Alert accepted in the commuter console"
          : status === "resolved"
            ? "Incident resolved — great work"
            : "Alert declined";
      toast(status === "declined" ? "info" : "success", msg);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Action failed");
    }
  };

  const activeSos = alerts.filter(
    (a) => a.status === "pending" || a.status === "accepted",
  );

  return (
    <div className="min-h-screen bg-base">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-white/6 bg-base/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1560px] items-center gap-4 px-4 py-3 lg:px-6">
          <Link href="/" aria-label="SafeRide home">
            <LogoWordmark size={30} />
          </Link>
          <span className="hidden rounded-full border border-violet/25 bg-violet/10 px-2.5 py-1 font-mono text-[9px] tracking-[0.18em] text-violet uppercase md:block">
            Guardian command
          </span>
          <div className="ml-auto flex items-center gap-2.5">
            {feed !== "ready" ? (
              <span role="status" className="text-xs text-mute">{feed === "loading" ? "Connecting…" : "Inbox offline"}</span>
            ) : activeSos.length > 0 ? (
              <span className="animate-blink flex items-center gap-1.5 rounded-full border border-rose/40 bg-rose/15 px-2.5 py-1 font-mono text-[9px] font-bold tracking-wider text-rose uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-rose" />
                {activeSos.length} live
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 rounded-full border border-mint/30 bg-mint/10 px-2.5 py-1 font-mono text-[9px] tracking-wider text-mint uppercase sm:flex">
                <span className="h-1.5 w-1.5 rounded-full bg-mint" />
                Network calm
              </span>
            )}
            <span className="hidden font-mono text-[12px] text-mute tabular-nums md:block">
              <LiveClock />
            </span>
            <Link
              href="/dashboard"
              className="rounded-lg border border-white/14 bg-white/[0.05] px-3 py-1.5 text-[11.5px] font-bold text-mute transition-colors hover:bg-white/10 hover:text-ink"
            >
              Commuter view
            </Link>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-emerald-950 bg-mint"
              title="Capt. Meera Nair — Night Patrol · District 4"
            >
              MN
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1560px] px-4 pt-5 pb-12 lg:px-6">
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[330px_minmax(0,1fr)_330px]">
          {/* Left — alerts */}
          <div className="order-2 h-[560px] xl:order-1 xl:h-auto xl:min-h-[620px]">
            <AlertsQueue feed={feed} alerts={alerts} onAction={handleAction} />
          </div>

          {/* Center — map + zone table */}
          <div className="order-1 flex flex-col gap-4 xl:order-2">
            <div className="glass relative h-[440px] overflow-hidden rounded-2xl xl:h-[430px] xl:min-h-0">
              <SafetyMap
                zones={zones}
                incidents={incidents.slice(0, 55)}
                sosList={activeSos.map((a) => ({ lat: a.lat, lng: a.lng, active: true }))}
              />
              <div className="pointer-events-none absolute top-4 left-4 flex flex-col gap-1.5">
                <span className="glass-deep w-fit rounded-lg px-2.5 py-1.5 font-mono text-[9px] tracking-[0.16em] text-mute uppercase">
                  City threat grid · hazard zones
                </span>
              </div>
              <div className="pointer-events-none absolute right-4 bottom-4 flex flex-wrap justify-end gap-2">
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
              </div>
            </div>

            {/* Zone table */}
            <div className="glass rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <Target size={14} className="text-violet" />
                <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
                  Clustered hazard zones — K-Means
                </h3>
              </div>
              <div className="space-y-1.5">
                {zones.map((z, i) => (
                  <div
                    key={z.id}
                    className="flex items-center gap-3 rounded-xl border border-white/6 bg-white/[0.025] px-3.5 py-2.5"
                  >
                    <span
                      className="font-display w-6 text-[15px] font-bold"
                      style={{ color: RISK_COLORS[z.riskLevel] }}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-semibold text-ink">
                        {z.label}
                      </p>
                      <p className="truncate font-mono text-[9.5px] text-faint">
                        r {z.radiusKm.toFixed(2)} km · top: {z.topCategory}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] text-mute tabular-nums">
                      {z.incidentCount} pts
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider uppercase"
                      style={{
                        color: RISK_COLORS[z.riskLevel],
                        background: `${RISK_COLORS[z.riskLevel]}1c`,
                      }}
                    >
                      {z.riskLevel}
                    </span>
                  </div>
                ))}
                {zones.length === 0 && (
                  <p className="rounded-xl border border-dashed border-white/12 px-3 py-4 text-center text-[12px] text-faint">
                    Clusters compute once incident data is seeded.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right — stats */}
          <div className="order-3 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <StatTile
                icon={Siren}
                tone="#ff3e63"
                label="Active SOS"
                value={String(activeSos.length)}
              />
              <StatTile
                icon={Activity}
                tone="#ffb454"
                label="Reports 24h"
                value={stats ? String(stats.counts.incidents24h) : "—"}
              />
              <StatTile
                icon={Timer}
                tone="#5aa8ff"
                label="Avg alert update"
                value={stats ? `${stats.counts.avgResponseMins}m` : "—"}
              />
              <StatTile
                icon={TrendingUp}
                tone="#36dba7"
                label="Resolution rate"
                value={stats ? `${stats.counts.resolutionRate}%` : "—"}
              />
            </div>

            <div className="glass rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <Radar size={14} className="text-mint" />
                <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
                  Incident mix
                </h3>
              </div>
              <DonutChart data={stats?.byCategory ?? []} />
            </div>

            <div className="glass rounded-2xl p-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="font-display text-[11px] font-semibold tracking-[0.16em] text-mute uppercase">
                  Reports by hour
                </h3>
                <span className="font-mono text-[9px] text-faint">24H</span>
              </div>
              <AreaChart data={stats?.byHour ?? []} />
              <p className="mt-1 text-center font-mono text-[8.5px] tracking-wider text-faint uppercase">
                Peak exposure window 19:00 – 02:00
              </p>
            </div>
          </div>
        </section>

        <p className="mt-8 text-center font-mono text-[9px] tracking-[0.2em] text-faint uppercase">
          Guardian console · live sync every 4s · responses notify commuters instantly
        </p>
      </main>
    </div>
  );
}
