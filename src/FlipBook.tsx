"use client";

import { Children, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type FlipBookProps = {
  /** The pages, in order. The first is the front cover. */
  children: ReactNode;
  /** Aspect ratio of one page: width / height. */
  pageRatio?: number;
  /** "auto" shows two-page spreads on wide screens and one page on narrow ones. */
  mode?: "auto" | "spread" | "single";
  /** Width below which "auto" shows one page, in px. */
  breakpoint?: number;
  /** ms for a page turn. */
  duration?: number;
  /** Color of the back of a page in single-page mode. */
  paper?: string;
  className?: string;
  style?: CSSProperties;
  onPageChange?: (page: number) => void;
  /** Labels, e.g. in Bangla. */
  labels?: { next?: string; prev?: string; page?: string; of?: string };
  /** Accessible name. */
  label?: string;
};

/**
 * A catalogue, menu or brochure with real page turns. Drag a page from its edge, click either side,
 * or use the arrow keys. Two-page spreads on wide screens, one page at a time on phones.
 * Pages are any elements (pictures, text, prices); give the book a width and it keeps the page ratio.
 */
export default function FlipBook({
  children,
  pageRatio = 0.72,
  mode = "auto",
  breakpoint = 720,
  duration = 800,
  paper = "#f4f1ea",
  className = "",
  style,
  onPageChange,
  labels = {},
  label = "Book",
}: FlipBookProps) {
  const L = { next: "Next page", prev: "Previous page", page: "Page", of: "of", ...labels };
  const pages = Children.toArray(children);
  const rootRef = useRef<HTMLDivElement>(null);
  const leavesRef = useRef<(HTMLDivElement | null)[]>([]);
  const [narrow, setNarrow] = useState(false);
  const single = mode === "single" || (mode === "auto" && narrow);
  // Each leaf has a front and a back. Spreads: leaf k = pages 2k (front) and 2k+1 (back). Single: one page per leaf.
  const leafCount = single ? pages.length : Math.ceil(pages.length / 2);
  const [turned, setTurned] = useState(0); // how many leaves are turned to the left
  const anim = useRef<{ leaf: number; from: number; to: number; t0: number; dur: number } | null>(null);
  const dragRef = useRef<{ leaf: number; x: number; w: number; dir: 1 | -1; angle: number; pid: number } | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    const el = rootRef.current;
    if (!el || mode !== "auto") return;
    const ro = new ResizeObserver(() => setNarrow(el.parentElement ? el.parentElement.clientWidth < breakpoint : window.innerWidth < breakpoint));
    ro.observe(el.parentElement ?? el);
    return () => ro.disconnect();
  }, [mode, breakpoint]);

  useEffect(() => setTurned((t) => Math.min(t, leafCount)), [leafCount]);

  const pageChange = useRef(onPageChange);
  pageChange.current = onPageChange;
  useEffect(() => {
    pageChange.current?.(single ? turned : Math.max(0, turned * 2 - 1));
  }, [turned, single]);

  // Angle of each leaf: 0 = lying on the right, -180 = turned over to the left.
  const setAngle = (k: number, a: number) => {
    const el = leavesRef.current[k];
    if (!el) return;
    el.style.transform = `rotateY(${a}deg)`;
    const lift = Math.sin((-a * Math.PI) / 180);
    el.style.setProperty("--lift", lift.toFixed(3));
    el.style.zIndex = String(a !== 0 && a !== -180 ? 1000 : a === 0 ? leafCount - k : k + 1);
    // In single-page mode a turned leaf disappears off to the left.
    if (single) el.style.opacity = a <= -179 ? "0" : "1";
  };
  const layout = useCallback(() => {
    for (let k = 0; k < leafCount; k++) setAngle(k, k < turned ? -180 : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leafCount, turned, single]);
  useEffect(layout, [layout]);

  const animate = (leaf: number, from: number, to: number, after: () => void) => {
    cancelAnimationFrame(raf.current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dur = reduced ? 1 : duration * (Math.abs(to - from) / 180);
    anim.current = { leaf, from, to, t0: performance.now(), dur };
    const step = (now: number) => {
      const a = anim.current!;
      const t = Math.min(1, (now - a.t0) / Math.max(1, a.dur));
      const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      setAngle(a.leaf, a.from + (a.to - a.from) * e);
      if (t < 1) raf.current = requestAnimationFrame(step);
      else {
        anim.current = null;
        after();
      }
    };
    raf.current = requestAnimationFrame(step);
  };

  const next = useCallback(() => {
    if (anim.current || turned >= leafCount) return;
    const k = turned;
    animate(k, 0, -180, () => setTurned(k + 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned, leafCount]);
  const prev = useCallback(() => {
    if (anim.current || turned <= 0) return;
    const k = turned - 1;
    animate(k, -180, 0, () => setTurned(k));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned]);

  // Drag a page by its edge.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onDown = (e: PointerEvent) => {
      if (anim.current || (e.target as Element).closest("button,a,input")) return;
      const r = root.getBoundingClientRect();
      const x = e.clientX - r.left;
      const half = single ? 0 : r.width / 2;
      const rightSide = x > half;
      const dir: 1 | -1 = rightSide ? 1 : -1;
      if ((dir === 1 && turned >= leafCount) || (dir === -1 && turned <= 0)) return;
      dragRef.current = { leaf: dir === 1 ? turned : turned - 1, x: e.clientX, w: single ? r.width : r.width / 2, dir, angle: dir === 1 ? 0 : -180, pid: e.pointerId };
    };
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pid) return;
      const dx = e.clientX - d.x;
      if (Math.abs(dx) > 6 && !root.hasPointerCapture(d.pid)) root.setPointerCapture(d.pid);
      if (!root.hasPointerCapture(d.pid)) return;
      // Moving the pointer one page-width turns the page all the way.
      const p = Math.max(0, Math.min(1, (d.dir === 1 ? -dx : dx) / (d.w * 1.1)));
      d.angle = d.dir === 1 ? -180 * p : -180 + 180 * p;
      setAngle(d.leaf, d.angle);
    };
    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pid) return;
      dragRef.current = null;
      const dragged = root.hasPointerCapture(d.pid);
      if (dragged) root.releasePointerCapture(d.pid);
      if (!dragged) {
        // A plain click: turn toward the side that was clicked.
        if (d.dir === 1) next();
        else prev();
        return;
      }
      const done = d.dir === 1 ? d.angle < -60 : d.angle > -120;
      const to = done ? (d.dir === 1 ? -180 : 0) : d.dir === 1 ? 0 : -180;
      animate(d.leaf, d.angle, to, () => {
        if (done) setTurned(d.dir === 1 ? d.leaf + 1 : d.leaf);
        else layout();
      });
    };
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    return () => {
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turned, leafCount, single, next, prev, layout]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
    else return;
    e.preventDefault();
  };

  // Which pages are visible now, for the counter.
  const shownText = single
    ? `${L.page} ${Math.min(turned + 1, pages.length)} ${L.of} ${pages.length}`
    : turned === 0
      ? `${L.page} 1 ${L.of} ${pages.length}`
      : `${L.page} ${turned * 2}${turned * 2 + 1 <= pages.length ? `–${turned * 2 + 1}` : ""} ${L.of} ${pages.length}`;

  // While the book is closed (cover showing, or fully turned), slide it so the visible page is centred.
  const shift = single ? 0 : turned === 0 ? -25 : turned >= leafCount && pages.length % 2 === 0 ? 25 : 0;

  const face = (content: ReactNode, back: boolean): ReactNode => (
    <div className={`ab-fb-face ${back ? "ab-fb-back" : "ab-fb-front"}`}>
      {content}
      <span className="ab-fb-shade" aria-hidden="true" />
    </div>
  );

  return (
    <div className={className} style={style}>
      <div
        ref={rootRef}
        role="region"
        aria-roledescription="book"
        aria-label={label}
        tabIndex={0}
        onKeyDown={onKey}
        data-ab-fb=""
        data-single={single ? "" : undefined}
        style={{
          position: "relative",
          width: "100%",
          aspectRatio: String(single ? pageRatio : pageRatio * 2),
          perspective: "2400px",
          transform: `translateX(${shift}%)`,
          transition: "transform .6s cubic-bezier(.65,0,.35,1)",
          touchAction: "pan-y",
          userSelect: "none",
          cursor: "grab",
          ["--paper" as string]: paper,
        }}
      >
        <style href="animbits-flip-book" precedence="animbits">
          {`[data-ab-fb] .ab-fb-leaf{position:absolute;top:0;bottom:0;left:50%;width:50%;transform-origin:0 50%;transform-style:preserve-3d;will-change:transform}
[data-ab-fb][data-single] .ab-fb-leaf{left:0;width:100%;transition:opacity .2s}
[data-ab-fb] .ab-fb-face{position:absolute;inset:0;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:var(--paper);box-shadow:0 2px 14px rgba(0,0,0,.18)}
[data-ab-fb] .ab-fb-front{border-radius:0 6px 6px 0}
[data-ab-fb] .ab-fb-back{transform:rotateY(180deg);border-radius:6px 0 0 6px}
[data-ab-fb] .ab-fb-face>*:not(.ab-fb-shade){width:100%;height:100%}
[data-ab-fb] .ab-fb-shade{position:absolute;inset:0;pointer-events:none;opacity:var(--lift,0)}
[data-ab-fb] .ab-fb-front .ab-fb-shade{background:linear-gradient(90deg,rgba(0,0,0,.25),rgba(0,0,0,0) 30%,rgba(255,255,255,.12) 70%,rgba(0,0,0,.1))}
[data-ab-fb] .ab-fb-back .ab-fb-shade{background:linear-gradient(270deg,rgba(0,0,0,.25),rgba(0,0,0,0) 30%,rgba(255,255,255,.12) 70%,rgba(0,0,0,.1))}
[data-ab-fb] .ab-fb-front::after{content:"";position:absolute;left:0;top:0;bottom:0;width:18px;background:linear-gradient(90deg,rgba(0,0,0,.18),rgba(0,0,0,0));pointer-events:none}
[data-ab-fb] .ab-fb-back::after{content:"";position:absolute;right:0;top:0;bottom:0;width:18px;background:linear-gradient(270deg,rgba(0,0,0,.18),rgba(0,0,0,0));pointer-events:none}
[data-ab-fb]:focus-visible{outline:2px solid currentColor;outline-offset:8px}
@media (prefers-reduced-motion:reduce){[data-ab-fb]{transition:none!important}}`}
        </style>
        {Array.from({ length: leafCount }, (_, k) => {
          const front = single ? pages[k] : pages[2 * k];
          const back = single ? null : pages[2 * k + 1];
          const hidden = single ? k !== turned : !(k === turned || k === turned - 1);
          return (
            <div
              key={k}
              ref={(el) => {
                leavesRef.current[k] = el;
              }}
              className="ab-fb-leaf"
              aria-hidden={hidden || undefined}
              // Keep pages that aren't showing out of the tab order.
              inert={hidden || undefined}
            >
              {face(front, false)}
              {face(back ?? <div style={{ background: "var(--paper)" }} />, true)}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 18 }}>
        <button type="button" onClick={prev} disabled={turned <= 0} aria-label={L.prev} className="ab-fb-btn" style={btn}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
        <span aria-live="polite" style={{ fontSize: 14, minWidth: 110, textAlign: "center", opacity: 0.8 }}>{shownText}</span>
        <button type="button" onClick={next} disabled={turned >= leafCount} aria-label={L.next} className="ab-fb-btn" style={btn}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}

const btn: CSSProperties = { width: 40, height: 40, borderRadius: "50%", border: "1px solid currentColor", background: "none", color: "inherit", display: "grid", placeItems: "center", cursor: "pointer", opacity: 0.85 };
