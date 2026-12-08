import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ToasterProvider } from "@/components/ui/Toaster";

export const metadata: Metadata = {
  title: "Commuter Console — SafeRide",
};

export default function DashboardPage() {
  return (
    <ToasterProvider>
      <DashboardShell />
    </ToasterProvider>
  );
}
