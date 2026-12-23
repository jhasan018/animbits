"use client";

import { ScrollVelocityText } from "animbits/scroll-velocity-text";
import { useState } from "react";
import { track } from "@vercel/analytics";
import { docs } from "@/lib/catalog";

export default function Hero() {
  const [copied, setCopied] = useState(false);
  return (
    <section className="lib-hero">
      <h1>
        Animation components
        <br />
        for real client sites.
      </h1>
      <p>
        {docs.length} React and Next.js components for page transitions, scroll stories, product pages and forms. Bangla text stays whole, and slow phones get a lighter version.
      </p>
      <div className="lib-hero-actions">
        <button
          className="lib-install"
          onClick={() => {
            track("Copy", { what: "Install", page: "/" });
            return navigator.clipboard?.writeText("npm i animbits").then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            });
          }}
        >
          <code>npm i animbits</code>
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
        <a className="lib-ghost" href="/demo">
          See them in a real site
        </a>
      </div>
      <div className="lib-marquee" aria-hidden="true">
        <ScrollVelocityText speed={40} separator={<span className="lib-dot" />} gap="1.2em">
          <span>{docs.map((d) => <span className="n" key={d.id}>{d.name}</span>)}</span>
        </ScrollVelocityText>
      </div>
    </section>
  );
}
