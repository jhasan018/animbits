"use client";

import { useTransitionRouter } from "animbits/page-transition";
import { useEffect, useMemo, useRef, useState } from "react";
import { docs, short } from "@/lib/catalog";

/** ⌘K / Ctrl+K / "/" opens a quick search over every component. */
export default function CommandPalette() {
  const ref = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const router = useTransitionRouter();

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    return docs.filter((d) => !s || `${d.name} ${d.group} ${d.summary}`.toLowerCase().includes(s)).slice(0, 12);
  }, [q]);

  useEffect(() => {
    const open = () => {
      const d = ref.current;
      if (!d || d.open) return;
      setQ("");
      setI(0);
      d.showModal();
      requestAnimationFrame(() => input.current?.focus());
    };
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, [contenteditable]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("animbits:palette", open);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("animbits:palette", open);
    };
  }, []);

  const go = (id: string) => {
    ref.current?.close();
    router.push(`/c/${id}`);
  };

  return (
    <dialog ref={ref} className="lib-palette" aria-label="Search components" onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="lib-palette-in">
        <input
          ref={input}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setI(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") (e.preventDefault(), setI((x) => Math.min(results.length - 1, x + 1)));
            if (e.key === "ArrowUp") (e.preventDefault(), setI((x) => Math.max(0, x - 1)));
            if (e.key === "Enter" && results[i]) go(results[i].id);
          }}
          placeholder="Search components"
          aria-label="Search components"
          role="combobox"
          aria-expanded="true"
          aria-controls="lib-palette-list"
          aria-activedescendant={results[i] ? `pal-${results[i].id}` : undefined}
        />
        <ul id="lib-palette-list" role="listbox">
          {results.map((d, k) => (
            <li key={d.id} id={`pal-${d.id}`} role="option" aria-selected={k === i} onMouseEnter={() => setI(k)} onClick={() => go(d.id)}>
              <b>{d.name}</b>
              <span>{d.group}</span>
              <small>{short(d)}</small>
            </li>
          ))}
          {!results.length ? <li className="empty">No component matches “{q}”.</li> : null}
        </ul>
        <p className="lib-palette-keys">↑↓ to move · Enter to open · Esc to close</p>
      </div>
    </dialog>
  );
}
