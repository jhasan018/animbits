import Hero from "@/components/Hero";
import WorkGrid from "@/components/WorkGrid";
import Process from "@/components/Process";
import Product from "@/components/Product";
import Pricing from "@/components/Pricing";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import Marquee from "@/components/Marquee";
import Studio from "@/components/Studio";
import { SectionMinimap } from "animbits/section-minimap";

export default function Home() {
  return (
    <>
      <SectionMinimap selector="[data-minimap-label]" labels="active" />
      <Hero />
      <main>
        <Marquee />
        <WorkGrid />
        <Process />
        <Product />
        <Studio />
        <Pricing />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
