"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import CopyButton from "./CopyButton";
import Specimen from "./Specimen";
import { effects, groups, type CursorEffect } from "./effects";

const FluidCursor = dynamic(() => import("animbits/fluid-cursor").then((m) => m.FluidCursor), { ssr: false });
const CursorTrail = dynamic(() => import("animbits/cursor-trail").then((m) => m.CursorTrail), { ssr: false });
const BlobCursor = dynamic(() => import("animbits/blob-cursor").then((m) => m.BlobCursor), { ssr: false });
const ClickSpark = dynamic(() => import("animbits/click-spark").then((m) => m.ClickSpark), { ssr: false });

const cursorOptions: { id: CursorEffect; name: string }[] = [
  { id: "fluid-cursor", name: "FluidCursor" },
  { id: "cursor-trail", name: "CursorTrail" },
  { id: "blob-cursor", name: "BlobCursor" },
  { id: "click-spark", name: "ClickSpark" },
];

export default function Shell() {
  const [cursor, setCursor] = useState<CursorEffect | null>(null);
  const [active, setActive] = useState<string>("");

  // Highlight the effect currently in view in the sidebar.
  useEffect(() => {
    const els = effects.map((e) => document.getElementById(e.id)).filter(Boolean) as HTMLElement[];
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) visible.set(en.target.id, en.isIntersecting ? en.intersectionRatio : 0);
        let best = "";
        let bestRatio = 0;
        for (const e of effects) {
          const r = visible.get(e.id) ?? 0;
          if (r > bestRatio) {
            best = e.id;
            bestRatio = r;
          }
        }
        if (best) setActive(best);
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1], rootMargin: "-10% 0px -40% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  // Keep the highlighted link visible inside the sidebar's own scroll.
  useEffect(() => {
    if (!active) return;
    const link = document.querySelector<HTMLElement>(`.nav-list a[href="#${active}"]`);
    link?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <div className="shell">
      <aside className="side" aria-label="Effects">
        <div>
          <a className="wordmark" href="#top">
            animbits
          </a>
          <span className="version">Version 0.2.0, MIT license</span>
        </div>
        <nav className="nav">
          {groups.map((g) => {
            const list = effects.filter((e) => e.group === g.id);
            return (
              <div className="nav-group" key={g.id}>
                <a className="nav-cat" href={`#group-${g.id}`}>
                  {g.name} <span>{list.length}</span>
                </a>
                <ul className="nav-list">
                  {list.map((e) => (
                    <li key={e.id}>
                      <a href={`#${e.id}`} aria-current={active === e.id ? "true" : undefined}>
                        {e.name}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="side-foot">
          <label>
            Page cursor
            <select value={cursor ?? ""} onChange={(e) => setCursor((e.target.value || null) as CursorEffect | null)}>
              <option value="">None</option>
              {cursorOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="side-links">
            <a href="https://www.npmjs.com/package/animbits">npm</a>
            <a href="https://devjahid.vercel.app/">Author</a>
          </div>
        </div>
      </aside>

      <main className="content" id="top">
        <div className="intro">
          <h1>{effects.length} animation components for React and Next.js</h1>
          <p>
            Text effects, cursors, WebGL backgrounds, 3D scenes, galleries and cards. Each one cleans up after itself, pauses when it is
            off-screen and respects reduced motion.
          </p>
          <div className="install">
            <code>npm i animbits</code>
            <CopyButton text="npm i animbits" />
          </div>
        </div>

        {groups.map((g) => (
          <section key={g.id} className="group" id={`group-${g.id}`} aria-labelledby={`group-${g.id}-title`}>
            <div className="group-head">
              <h2 id={`group-${g.id}-title`}>{g.name}</h2>
              <p>{g.blurb}</p>
            </div>
            <div className="grid">
              {effects
                .filter((e) => e.group === g.id)
                .map((e) => (
                  <Specimen key={e.id} effect={e} activeCursor={cursor} onCursor={setCursor} />
                ))}
            </div>
          </section>
        ))}

        <footer className="foot">
          <span>
            Made by <a href="https://devjahid.vercel.app/">Jahid Hasan</a>. MIT license.
          </span>
          <a href="https://www.npmjs.com/package/animbits">animbits on npm</a>
        </footer>
      </main>

      {cursor === "fluid-cursor" ? <FluidCursor /> : null}
      {cursor === "cursor-trail" ? <CursorTrail /> : null}
      {cursor === "blob-cursor" ? <BlobCursor /> : null}
      {cursor === "click-spark" ? <ClickSpark /> : null}
    </div>
  );
}
