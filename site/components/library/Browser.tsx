"use client";

import { useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { counts, docs, groups } from "@/lib/catalog";
import Card from "./Card";

type Group = (typeof groups)[number] | "All";
type VTDoc = Document & { startViewTransition?: (cb: () => void) => unknown };

export default function Browser() {
  const [group, setGroup] = useState<Group>("All");
  const [q, setQ] = useState("");

  // Cards slide to their new places when the filter changes.
  const animate = (change: () => void) => {
    const doc = document as VTDoc;
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return change();
    doc.startViewTransition(() => flushSync(change));
  };

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return docs.filter((d) => (group === "All" || d.group === group) && (!s || `${d.name} ${d.group} ${d.summary}`.toLowerCase().includes(s)));
  }, [group, q]);

  return (
    <section className="lib-browser" aria-label="Components">
      <div className="lib-filters">
        <div className="lib-chips" role="group" aria-label="Category">
          {(["All", ...groups] as Group[]).map((g) => (
            <button key={g} aria-pressed={group === g} onClick={() => animate(() => setGroup(g))}>
              {g} <span>{g === "All" ? docs.length : counts[g as (typeof groups)[number]]}</span>
            </button>
          ))}
        </div>
        <label className="lib-filter-search">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter components" aria-label="Filter components" />
        </label>
      </div>
      <p className="lib-count" aria-live="polite">
        {shown.length} {shown.length === 1 ? "component" : "components"}
      </p>
      <ul className="lib-grid">
        {shown.map((d) => (
          <Card key={d.id} d={d} />
        ))}
      </ul>
      {!shown.length ? <p className="lib-empty">Nothing matches “{q}”. Try another word, or pick All.</p> : null}
    </section>
  );
}
