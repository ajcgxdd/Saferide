import { Nav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { Marquee } from "@/components/landing/Marquee";
import { Bento } from "@/components/landing/Bento";
import { Pipeline } from "@/components/landing/Pipeline";
import { GuardianSection } from "@/components/landing/GuardianSection";
import { ApiSection } from "@/components/landing/ApiSection";
import { Footer } from "@/components/landing/Footer";

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-base">
      <Nav />
      <main>
        <Hero />
        <Marquee />
        <Bento />
        <Pipeline />
        <GuardianSection />
        <ApiSection />
      </main>
      <Footer />
    </div>
  );
}
