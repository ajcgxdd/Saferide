"use client";

import { useEffect, useState } from "react";
import { fmtClock } from "@/lib/format";

export function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return now ? fmtClock(now) : "––:––:––";
}
