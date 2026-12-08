import type { Metadata } from "next";
import { GuardianShell } from "@/components/guardian/GuardianShell";
import { ToasterProvider } from "@/components/ui/Toaster";

export const metadata: Metadata = {
  title: "Guardian Command — SafeRide",
};

export default function GuardianPage() {
  return (
    <ToasterProvider>
      <GuardianShell />
    </ToasterProvider>
  );
}
