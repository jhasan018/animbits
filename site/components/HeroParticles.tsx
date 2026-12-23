"use client";

import { ParticleMorph } from "animbits/particle-morph";
import { usePerformanceTier } from "animbits/utils";

/** Fewer particles on slow phones, using the same device check the components use. */
export default function HeroParticles() {
  const tier = usePerformanceTier();
  return (
    <ParticleMorph
      key={tier}
      words={["Oxbow", "Design", "Code", "Motion"]}
      colors={["#f2b705", "#ffffff"]}
      height="min(58vh, 560px)"
      particleCount={tier === "low" ? 9000 : 20000}
      particleSize={tier === "low" ? 3 : 2.6}
      fontFamily="'Archivo Variable', sans-serif"
      fontWeight={800}
      interval={3400}
    />
  );
}
