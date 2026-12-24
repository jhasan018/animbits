"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type StackLevel = {
  id: string;
  label: string;
  /** What's drawn on the floor plate: an image URL or your own element (e.g. an SVG plan). */
  plan: string | ReactNode;
  /** Text in the side panel. */
  info?: ReactNode;
  /** Short facts, e.g. ["4 apartments", "From ৳3.1Cr"]. */
  facts?: string[];
};

type FloorStackProps = {
  /** Bottom level first. */
  levels: StackLevel[];
  /** Plate size in px (it shrinks to fit). */
  size?: number;
  /** Space between plates when apart. */
  gap?: number;
  accent?: string;
  /** Plate colour behind the plan. */
  plate?: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * A building's floors as a 3D stack of plates that spread apart as it scrolls into view. Hover or focus a
 * level to lift it out; choose it to see its plan face-on with details beside it.
 */
export default function FloorStack({ levels, size = 420, gap = 70, accent = "#3b82f6", plate = "#f4f5f7", className = "", style }: FloorStackProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [spread, setSpread] = useState(0);
  const [hot, setHot] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const n = levels.length;

  // Spread the plates apart as the stack moves up the screen.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setSpread(1);
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      const t = (vh - r.top) / (vh * 0.9);
      setSpread(Math.max(0, Math.min(1, t)));
    };
    const on = () => !raf && (raf = requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
      cancelAnimationFrame(raf);
    };
  }, []);

  const ease = spread * spread * (3 - 2 * spread);
  const active = open ?? hot;
  const sel = open == null ? null : levels[open];

  return (
    <div
      ref={rootRef}
      className={className}
      data-ab-fs=""
      data-open={open != null ? "" : undefined}
      style={{ ["--ab-fs" as string]: accent, ["--ab-fs-size" as string]: `${size}px`, ["--ab-fs-plate" as string]: plate, ...style }}
    >
      <style href="animbits-floor-stack" precedence="animbits">
        {`[data-ab-fs]{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(220px,1fr);gap:clamp(16px,3vw,40px);align-items:center}
[data-ab-fs] .ab-fs-scene{position:relative;height:calc(min(var(--ab-fs-size),80vw) * 1.5);perspective:2200px;display:grid;place-items:center}
[data-ab-fs] .ab-fs-world{position:relative;width:min(var(--ab-fs-size),72vw);aspect-ratio:1;transform-style:preserve-3d;transform:rotateX(58deg) rotateZ(-38deg);transition:transform .9s cubic-bezier(.22,1,.36,1)}
[data-ab-fs][data-open] .ab-fs-world{transform:rotateX(0deg) rotateZ(0deg)}
[data-ab-fs] .ab-fs-plate{all:unset;position:absolute;inset:0;box-sizing:border-box;border-radius:6px;background:var(--ab-fs-plate);color:#111;cursor:pointer;transform-style:preserve-3d;box-shadow:0 0 0 1px rgba(0,0,0,.08),0 30px 50px rgba(0,0,0,.25);transition:transform .7s cubic-bezier(.22,1,.36,1),opacity .5s,box-shadow .3s;overflow:hidden}
[data-ab-fs] .ab-fs-plate::after{content:"";position:absolute;inset:0;border-radius:6px;box-shadow:inset 0 0 0 3px var(--ab-fs);opacity:0;transition:opacity .3s}
[data-ab-fs] .ab-fs-plate[data-on]::after{opacity:1}
[data-ab-fs] .ab-fs-plate:focus-visible::after{opacity:1}
[data-ab-fs] .ab-fs-plate>img,[data-ab-fs] .ab-fs-plate>.ab-fs-art{position:absolute;inset:6%;width:88%;height:88%;object-fit:contain}
[data-ab-fs] .ab-fs-plate>.ab-fs-art>svg{width:100%;height:100%}
[data-ab-fs] .ab-fs-tag{position:absolute;left:8px;bottom:8px;font:700 13px/1 system-ui,sans-serif;padding:6px 9px;border-radius:6px;background:#111;color:#fff}
[data-ab-fs] .ab-fs-side{display:grid;gap:10px}
[data-ab-fs] .ab-fs-side h3{margin:0;font-size:clamp(22px,2.4vw,32px)}
[data-ab-fs] .ab-fs-side p{margin:0;opacity:.75}
[data-ab-fs] .ab-fs-facts{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:4px 0 0;padding:0}
[data-ab-fs] .ab-fs-facts li{font-size:13px;padding:6px 11px;border-radius:99px;background:color-mix(in srgb,var(--ab-fs) 16%,transparent);border:1px solid color-mix(in srgb,var(--ab-fs) 40%,transparent)}
[data-ab-fs] .ab-fs-levels{display:flex;flex-direction:column-reverse;gap:4px;list-style:none;margin:6px 0 0;padding:0}
[data-ab-fs] .ab-fs-levels button{all:unset;box-sizing:border-box;width:100%;padding:9px 12px;border-radius:10px;font-size:14px;cursor:pointer;border:1px solid transparent}
[data-ab-fs] .ab-fs-levels button[data-on]{background:rgba(127,127,127,.12)}
[data-ab-fs] .ab-fs-levels button[aria-pressed=true]{border-color:var(--ab-fs)}
[data-ab-fs] .ab-fs-levels button:focus-visible{outline:2px solid var(--ab-fs)}
[data-ab-fs] .ab-fs-back{all:unset;justify-self:start;font-size:14px;font-weight:600;cursor:pointer;padding:8px 14px;border-radius:99px;border:1px solid rgba(127,127,127,.35)}
[data-ab-fs] .ab-fs-back:focus-visible{outline:2px solid var(--ab-fs)}
@media (max-width:760px){[data-ab-fs]{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){[data-ab-fs] .ab-fs-world,[data-ab-fs] .ab-fs-plate{transition:none}}`}
      </style>
      <div className="ab-fs-scene" onPointerLeave={() => setHot(null)}>
        <div className="ab-fs-world">
          {levels.map((l, i) => {
            const base = (i - (n - 1) / 2) * gap * ease;
            let z = base, op = 1;
            if (open != null) {
              z = 0;
              op = i === open ? 1 : 0;
            } else if (hot === i) z = base + gap * 0.7;
            else if (hot != null && i > hot) z = base + gap * 0.9;
            return (
              <button
                key={l.id}
                type="button"
                className="ab-fs-plate"
                aria-label={l.label}
                aria-pressed={open === i}
                data-on={active === i ? "" : undefined}
                tabIndex={open != null && open !== i ? -1 : 0}
                style={{ transform: `translateZ(${z}px)`, opacity: op, zIndex: i, pointerEvents: open != null && open !== i ? "none" : undefined }}
                onPointerEnter={(e) => e.pointerType === "mouse" && open == null && setHot(i)}
                onFocus={() => open == null && setHot(i)}
                onBlur={() => setHot(null)}
                onClick={() => setOpen(open === i ? null : i)}
              >
                {typeof l.plan === "string" ? <img src={l.plan} alt="" /> : <span className="ab-fs-art">{l.plan}</span>}
                <span className="ab-fs-tag">{l.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="ab-fs-side" aria-live="polite">
        {sel ? (
          <>
            <h3>{sel.label}</h3>
            {sel.info ? <p>{sel.info}</p> : null}
            {sel.facts?.length ? (
              <ul className="ab-fs-facts">
                {sel.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            ) : null}
            <button type="button" className="ab-fs-back" onClick={() => setOpen(null)}>
              ← All floors
            </button>
          </>
        ) : (
          <>
            <h3>{active != null ? levels[active].label : "Floors"}</h3>
            {active != null && levels[active].info ? <p>{levels[active].info}</p> : null}
            <ul className="ab-fs-levels">
              {levels.map((l, i) => (
                <li key={l.id}>
                  <button type="button" aria-pressed={open === i} data-on={active === i ? "" : undefined} onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(null)} onClick={() => setOpen(i)}>
                    {l.label}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
