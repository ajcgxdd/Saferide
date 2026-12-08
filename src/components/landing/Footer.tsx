"use client";

import Link from "next/link";
import { LogoMark } from "@/components/ui/Logo";

const TECH = ["Next.js 16", "Tailwind v4", "Drizzle ORM", "PostgreSQL", "K-Means", "LogReg", "Framer Motion"];

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/6">
      <div className="mx-auto max-w-[1400px] px-4 pt-16 lg:px-6">
        <div className="flex flex-col items-start justify-between gap-10 pb-14 lg:flex-row">
          <div>
            <div className="flex items-center gap-3">
              <LogoMark size={40} />
              <div>
                <p className="font-display text-[16px] font-bold tracking-[0.18em]">
                  SAFE<span className="text-gradient">RIDE</span>
                </p>
                <p className="font-mono text-[9px] tracking-[0.2em] text-faint uppercase">
                  Women&apos;s safety analytics platform
                </p>
              </div>
            </div>
            <p className="mt-5 max-w-[340px] text-[13px] leading-relaxed text-mute">
              A full-stack safety layer — SOS alerting, live GPS, hazard-zone
              clustering and incident prediction, engineered to get her home
              safe.
            </p>
            <div className="mt-6 flex flex-wrap gap-1.5">
              {TECH.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[9px] tracking-wider text-faint uppercase"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-[13px] sm:grid-cols-3">
            <div className="space-y-3">
              <p className="font-mono text-[9px] tracking-[0.22em] text-faint uppercase">Consoles</p>
              <Link href="/dashboard" className="block text-mute transition-colors hover:text-ink">
                Commuter dashboard
              </Link>
              <Link href="/guardian" className="block text-mute transition-colors hover:text-ink">
                Guardian command
              </Link>
            </div>
            <div className="space-y-3">
              <p className="font-mono text-[9px] tracking-[0.22em] text-faint uppercase">Platform</p>
              <a href="#platform" className="block text-mute transition-colors hover:text-ink">Features</a>
              <a href="#analytics" className="block text-mute transition-colors hover:text-ink">Analytics pipeline</a>
              <a href="#api" className="block text-mute transition-colors hover:text-ink">REST API</a>
              <a href="/saferide-guide.html" className="block text-mute transition-colors hover:text-ink">Interactive system guide</a>
            </div>
            <div className="space-y-3">
              <p className="font-mono text-[9px] tracking-[0.22em] text-faint uppercase">Data</p>
              <a href="/api/analytics/hazard-zones" className="block text-mute transition-colors hover:text-ink">
                Hazard zones JSON
              </a>
              <a href="/api/stats" className="block text-mute transition-colors hover:text-ink">
                Stats JSON
              </a>
            </div>
          </div>
        </div>

        <p className="font-display pointer-events-none text-center text-[16vw] leading-[0.78] font-bold tracking-[-0.04em] text-white/[0.035] select-none lg:text-[190px]">
          SAFERIDE
        </p>

        <div className="flex flex-col items-center justify-between gap-2 border-t border-white/6 py-6 sm:flex-row">
          <p className="font-mono text-[9.5px] tracking-[0.18em] text-faint uppercase">
            © 2026 SafeRide · Built for safer nights
          </p>
          <p className="font-mono text-[9.5px] tracking-[0.18em] text-faint uppercase">
            Demo environment · seeded dataset
          </p>
        </div>
      </div>
    </footer>
  );
}
