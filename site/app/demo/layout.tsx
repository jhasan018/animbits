import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageTransition } from "animbits/page-transition";
import { Preloader } from "animbits/preloader";
import { ContextCursor } from "animbits/context-cursor";
import DemoBar from "@/components/DemoBar";

export const metadata: Metadata = { title: "Oxbow: a demo site built with animbits" };

export default function DemoLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Preloader exit="curtain" background="#f2b705" color="#000" label="Oxbow, a studio in Dhaka" counterClassName="preloader-count" />
      <ContextCursor color="#f2b705" textColor="#000" />
      <DemoBar />
      <PageTransition type="fade" duration={500}>
        {children}
      </PageTransition>
    </>
  );
}
