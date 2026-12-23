import type { ReactNode } from "react";
import { PageTransition } from "animbits/page-transition";
import "./preview.css";

export const metadata = { robots: { index: false } };

export default function PreviewLayout({ children }: { children: ReactNode }) {
  return (
    <div className="pv">
      <PageTransition type="fade" duration={450}>
        {children}
      </PageTransition>
    </div>
  );
}
