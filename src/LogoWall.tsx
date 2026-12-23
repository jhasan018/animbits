"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type Logo = {
  name: string;
  /** An image URL… */
  src?: string;
  /** …or your own element (an inline SVG, a styled wordmark). */
  node?: ReactNode;
};

type LogoWallProps = {
  logos: Logo[];
  /** How many logos show at once. The rest rotate in. */
  slots?: number;
  /** Columns on wide screens. */
  columns?: number;
  /** Columns on narrow screens. */
  mobileColumns?: number;
  /** Time between swaps, in ms. */
  interval?: number;
  /** How a logo changes. */
  transition?: "flip" | "fade" | "slide";
  /** Stop swapping while the pointer is over the wall. */
  pauseOnHover?: boolean;
  /** Height of each cell. Any CSS length. */
  cellHeight?: string;
  /** Accessible heading for the list of names. */
  label?: string;
  className?: string;
  style?: CSSProperties;
};

const CSS = `
.ab-lw{display:grid;grid-template-columns:repeat(var(--ab-lw-cols),minmax(0,1fr));gap:1px}
.ab-lw-cell{position:relative;height:var(--ab-lw-h);perspective:600px;overflow:hidden}
.ab-lw-face{position:absolute;inset:0;display:grid;place-items:center;padding:12%;backface-visibility:hidden;transition:transform .7s cubic-bezier(.65,0,.35,1),opacity .5s ease}
.ab-lw-face img{max-width:100%;max-height:100%;object-fit:contain}
.ab-lw[data-t=flip] .ab-lw-face[data-out]{transform:rotateX(90deg);opacity:0}
.ab-lw[data-t=flip] .ab-lw-face[data-in]{transform:rotateX(-90deg);opacity:0}
.ab-lw[data-t=slide] .ab-lw-face[data-out]{transform:translateY(-100%)}
.ab-lw[data-t=slide] .ab-lw-face[data-in]{transform:translateY(100%)}
.ab-lw[data-t=fade] .ab-lw-face[data-out],.ab-lw[data-t=fade] .ab-lw-face[data-in]{opacity:0}
.ab-lw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);margin:0;padding:0}
@media (max-width:640px){.ab-lw{--ab-lw-cols:var(--ab-lw-mcols)!important}}
@media (prefers-reduced-motion:reduce){.ab-lw-face{transition:none}}
`;

type Cell = { cur: number; prev: number | null; tick: number };

/**
 * A wall of client logos that swap in place, a few at a time, so a long client list fits in a small grid.
 * Screen readers get the full list of names once.
 */
export default function LogoWall({
  logos,
  slots = 8,
  columns = 4,
  mobileColumns = 2,
  interval = 2200,
  transition = "flip",
  pauseOnHover = true,
  cellHeight = "120px",
  label = "Clients",
  className = "",
  style,
}: LogoWallProps) {
  const n = Math.min(slots, logos.length);
  const [cells, setCells] = useState<Cell[]>(() => Array.from({ length: n }, (_, i) => ({ cur: i, prev: null, tick: 0 })));
  const rootRef = useRef<HTMLDivElement>(null);
  const queue = useRef<number[]>([]);
  const lastSlot = useRef(-1);

  useEffect(() => {
    setCells(Array.from({ length: n }, (_, i) => ({ cur: i, prev: null, tick: 0 })));
    queue.current = Array.from({ length: Math.max(0, logos.length - n) }, (_, k) => n + k);
  }, [n, logos.length]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || logos.length <= n) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    let hovered = false;
    let timer = 0;

    const swap = () => {
      if (!visible || hovered || document.hidden || !queue.current.length) return;
      setCells((cs) => {
        // Pick a slot, never the same one twice in a row.
        let slot = Math.floor(Math.random() * cs.length);
        if (slot === lastSlot.current) slot = (slot + 1 + Math.floor(Math.random() * (cs.length - 1))) % cs.length;
        lastSlot.current = slot;
        const incoming = queue.current.shift()!;
        const outgoing = cs[slot].cur;
        queue.current.push(outgoing);
        return cs.map((c, i) => (i === slot ? { cur: incoming, prev: outgoing, tick: c.tick + 1 } : c));
      });
    };
    const loop = () => {
      swap();
      timer = window.setTimeout(loop, interval);
    };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(root);
    const enter = () => (hovered = pauseOnHover);
    const leave = () => (hovered = false);
    root.addEventListener("pointerenter", enter);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("focusin", enter);
    root.addEventListener("focusout", leave);
    timer = window.setTimeout(loop, interval);
    return () => {
      clearTimeout(timer);
      io.disconnect();
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("focusin", enter);
      root.removeEventListener("focusout", leave);
    };
  }, [logos.length, n, interval, pauseOnHover]);

  const face = (i: number) => {
    const l = logos[i];
    // eslint-disable-next-line @next/next/no-img-element
    return l.node ?? (l.src ? <img src={l.src} alt="" draggable={false} /> : <span>{l.name}</span>);
  };
  const vars = { "--ab-lw-cols": columns, "--ab-lw-mcols": mobileColumns, "--ab-lw-h": cellHeight, ...style } as CSSProperties;

  return (
    <div className={className} style={{ position: "relative" }}>
      <style href="animbits-logo-wall" precedence="animbits">
        {CSS}
      </style>
      <ul className="ab-lw-sr" aria-label={label}>
        {logos.map((l) => (
          <li key={l.name}>{l.name}</li>
        ))}
      </ul>
      <div ref={rootRef} className="ab-lw" data-t={transition} style={vars} aria-hidden="true">
        {cells.map((c, i) => (
          <div key={i} className="ab-lw-cell">
            {c.prev !== null ? <Face key={`o${c.tick}`} out>{face(c.prev)}</Face> : null}
            <Face key={`i${c.tick}`} enter={c.tick > 0}>
              {face(c.cur)}
            </Face>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One logo face. It mounts in its start state and moves to its end state on the next frame. */
function Face({ children, out, enter }: { children: ReactNode; out?: boolean; enter?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (out) el.setAttribute("data-out", "");
        else el.removeAttribute("data-in");
      })
    );
    return () => cancelAnimationFrame(id);
  }, [out]);
  return (
    <div ref={ref} className="ab-lw-face" data-in={enter ? "" : undefined}>
      {children}
    </div>
  );
}
