import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource-variable/noto-sans-bengali";
import "./globals.css";
import SiteAnalytics from "@/components/SiteAnalytics";

export const metadata: Metadata = {
  title: "animbits: animation components for real client sites",
  description:
    "Page transitions, scroll stories, product viewers, forms and pricing that animate, for React and Next.js. Correct Bangla text, light on slow phones.",
};

export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <SiteAnalytics />
      </body>
    </html>
  );
}
