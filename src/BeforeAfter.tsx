"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

type BeforeAfterProps = {
  /** Image on the left: the "before". */
  before: string;
  beforeAlt: string;
  /** Image on the right: the "after". */
  after: string;
  afterAlt: string;
  /** "line": a straight edge. "liquid": wobbles when you drag and settles like water. "torn": a ripped-paper edge. */
  divider?: "line" | "liquid" | "torn";
  /** Starting position, 0–100 (percent from the left). */
  initial?: number;
  /** Corner labels. Pass null to hide one. */
  beforeLabel?: ReactNode;
  afterLabel?: ReactNode;
  /** Color of the handle and the line. */
  color?: string;
  /** Accessible name of the slider. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
  onChange?: (percent: number) => void;
};

const CSS = `
.ab-ba{position:relative;overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none;cursor:ew-resize;isolation:isolate}
.ab-ba img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none;-webkit-user-drag:none}
.ab-ba>.ab-ba-before{width:100%;height:auto}
.ab-ba .ab-ba-top{position:absolute;inset:0}
.ab-ba .ab-ba-paper{position:absolute;inset:0;background:#f4efe6}
.ab-ba .ab-ba-shadow{position:absolute;inset:0;filter:drop-shadow(-6px 0 8px rgba(0,0,0,.35))}
.ab-ba .ab-ba-lbl{position:absolute;bottom:12px;padding:4px 10px;border-radius:99px;background:rgba(0,0,0,.6);color:#fff;font-size:13px;font-weight:600;pointer-events:none;z-index:2}
.ab-ba .ab-ba-line{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;pointer-events:none;z-index:2}
.ab-ba .ab-ba-handle{position:absolute;top:50%;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;display:grid;place-items:center;box-shadow:0 4px 14px rgba(0,0,0,.3);cursor:ew-resize;z-index:3;outline:none}
.ab-ba .ab-ba-handle:focus-visible{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--ab-ba-c)}
.ab-ba .ab-ba-handle svg{width:22px;height:22px}
`;

// Small seeded random, so the torn edge is the same on the server and in the browser.
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

/**
 * Drag to compare two images. Works with a mouse, a finger, or the arrow keys on the handle.
 */
export default function BeforeAfter({
  before,
  beforeAlt,
  after,
  afterAlt,
  divider = "liquid",
  initial = 50,
  beforeLabel = "Before",
  afterLabel = "After",
  color = "#ffffff",
  ariaLabel = "Compare before and after",
  className = "",
  style,
  onChange,
}: BeforeAfterProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ setTarget: (p: number, jump?: boolean) => void; pos: () => number } | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const root = rootRef.current;
    const top = topRef.current;
    const handle = handleRef.current;
    const line = lineRef.current;
    if (!root || !top || !handle) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tearSeed = rng(7);
    const tear = Array.from({ length: 64 }, () => tearSeed());

    let pos = Math.min(100, Math.max(0, initial)); // shown position, %
    let target = pos;
    let amp = 0; // liquid wobble amplitude, px
    let ampVel = 0;
    let phase = 0;
    let raf = 0;
    let last = performance.now();

    const shape = (p: number, W: number, H: number, inset = 0) => {
      const x = (p / 100) * W;
      if (divider === "line") return `polygon(${x}px 0, ${W}px 0, ${W}px ${H}px, ${x}px ${H}px)`;
      const n = divider === "torn" ? 48 : 36;
      const pts: string[] = [`${W + 20}px -20px`];
      for (let i = 0; i <= n; i++) {
        const y = (i / n) * H;
        let dx: number;
        if (divider === "torn") {
          const r = tear[i % tear.length];
          dx = (r - 0.5) * 14 + Math.sin(i * 0.9) * 3 + inset;
        } else {
          dx = amp * Math.sin((y / H) * Math.PI * 2.2 + phase) * Math.sin((y / H) * Math.PI);
        }
        pts.push(`${x + dx}px ${y}px`);
      }
      pts.push(`${W + 20}px ${H + 20}px`);
      return `polygon(${pts.join(",")})`;
    };

    const render = () => {
      const W = root.clientWidth;
      const H = root.clientHeight;
      top.style.clipPath = shape(pos, W, H);
      if (paperRef.current) paperRef.current.style.clipPath = shape(pos, W, H, -5);
      const x = (pos / 100) * W;
      const wobbleAtHandle = divider === "liquid" ? amp * Math.sin(Math.PI * 1.1 + phase) : 0;
      handle.style.left = `${x + wobbleAtHandle}px`;
      if (line) line.style.left = `${x}px`;
      handle.setAttribute("aria-valuenow", String(Math.round(pos)));
      handle.setAttribute("aria-valuetext", `${Math.round(pos)}% before, ${100 - Math.round(pos)}% after`);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const prev = pos;
      pos += (target - pos) * (reduced ? 1 : Math.min(1, dt * 18));
      if (Math.abs(target - pos) < 0.01) pos = target;
      if (divider === "liquid" && !reduced) {
        // Drag speed pushes the wave; a damped spring pulls it back flat.
        const speed = ((pos - prev) / Math.max(dt, 0.001)) * (root.clientWidth / 100); // px/s
        const accel = -120 * amp - 7 * ampVel - speed * 2.4;
        ampVel += accel * dt;
        amp = Math.max(-60, Math.min(60, amp + ampVel * dt));
        phase += dt * 5;
      }
      render();
      if (pos !== target || Math.abs(amp) > 0.2 || Math.abs(ampVel) > 0.2) raf = requestAnimationFrame(tick);
      else {
        amp = 0;
        ampVel = 0;
        render();
        raf = 0;
      }
    };
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const setTarget = (p: number, jump = false) => {
      target = Math.min(100, Math.max(0, p));
      if (jump) pos = target;
      onChangeRef.current?.(target);
      kick();
    };
    api.current = { setTarget, pos: () => target };

    let dragging = false;
    const fromEvent = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      root.setPointerCapture(e.pointerId);
      setTarget(fromEvent(e));
    };
    const move = (e: PointerEvent) => dragging && setTarget(fromEvent(e));
    const up = () => (dragging = false);
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    const ro = new ResizeObserver(render);
    ro.observe(root);
    render();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
    };
  }, [divider, initial]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const a = api.current;
    if (!a) return;
    const step = e.shiftKey ? 10 : 2;
    const map: Record<string, number | undefined> = {
      ArrowLeft: a.pos() - step,
      ArrowDown: a.pos() - step,
      ArrowRight: a.pos() + step,
      ArrowUp: a.pos() + step,
      PageDown: a.pos() - 10,
      PageUp: a.pos() + 10,
      Home: 0,
      End: 100,
    };
    const v = map[e.key];
    if (v === undefined) return;
    e.preventDefault();
    a.setTarget(v);
  };

  const p = Math.min(100, Math.max(0, initial));
  return (
    <div ref={rootRef} className={`ab-ba ${className}`} style={{ ["--ab-ba-c" as string]: color, ...style }}>
      <style href="animbits-before-after" precedence="animbits">
        {CSS}
      </style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ab-ba-before" src={before} alt={beforeAlt} draggable={false} />
      <div className={divider === "torn" ? "ab-ba-shadow" : undefined} style={{ position: "absolute", inset: 0 }}>
        {divider === "torn" ? <div ref={paperRef} className="ab-ba-paper" /> : null}
        <div ref={topRef} className="ab-ba-top" style={{ clipPath: `inset(0 0 0 ${p}%)` }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={after} alt={afterAlt} draggable={false} />
        </div>
      </div>
      {divider === "line" ? <div ref={lineRef} className="ab-ba-line" style={{ left: `${p}%`, background: color }} /> : null}
      {beforeLabel !== null ? <span className="ab-ba-lbl" style={{ left: 12 }} aria-hidden="true">{beforeLabel}</span> : null}
      {afterLabel !== null ? <span className="ab-ba-lbl" style={{ right: 12 }} aria-hidden="true">{afterLabel}</span> : null}
      <div
        ref={handleRef}
        className="ab-ba-handle"
        role="slider"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(p)}
        aria-orientation="horizontal"
        onKeyDown={onKey}
        style={{ left: `${p}%`, background: color }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="#111" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 6l-5 6 5 6M15 6l5 6-5 6" />
        </svg>
      </div>
    </div>
  );
}
