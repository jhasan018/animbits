import type { ReactNode } from "react";
import { PageTransition } from "animbits/page-transition";
import TopNav from "@/components/library/TopNav";
import CommandPalette from "@/components/library/CommandPalette";
import "./library.css";

export default function LibraryLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lib">
      <PageTransition type="fade" duration={420}>
        <TopNav />
        {children}
        <CommandPalette />
      </PageTransition>
    </div>
  );
}
