"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { LogoWordmark } from "@/components/ui/Logo";

const LINKS = [
  { href: "#platform", label: "Platform" },
  { href: "#analytics", label: "Analytics" },
  { href: "#guardian", label: "Guardian" },
  { href: "#api", label: "API" },
];

export function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-[80]">
      <div className="mx-auto max-w-[1400px] px-4 pt-4 lg:px-6">
        <div className="glass-deep flex items-center gap-6 rounded-2xl px-4 py-2.5">
          <Link href="/" aria-label="SafeRide home">
            <LogoWordmark size={30} />
          </Link>
          <nav className="ml-4 hidden items-center gap-6 lg:flex">
            {LINKS.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-[13px] font-medium text-mute transition-colors hover:text-ink"
              >
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/guardian"
              className="hidden rounded-lg px-3 py-2 text-[12.5px] font-semibold text-mute transition-colors hover:text-ink sm:block"
            >
              Guardian command
            </Link>
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 rounded-lg bg-ink px-3.5 py-2 text-[12.5px] font-bold text-base transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              Open console
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
