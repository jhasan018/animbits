"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type FlashlightRevealProps = {
  /** What everyone sees: the dark surface. */
  children: ReactNode;
  /** What the light uncovers underneath: a picture, a message, a second design. */
  reveal: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Radius of the light, in px. */
  size?: number;
  /** Width of the soft edge, as a share of the radius (0–1). */
  softness?: number;
  /** The light grows a little while the cursor moves fast. */
  grow?: boolean;
  /** When nobody is pointing, the light drifts slowly on its own (always on touch screens). */
  wander?: boolean;
  /** Text read by screen readers in place of the revealed layer (which is hidden from them). Leave out if `reveal` is only decoration. */
  revealLabel?: string;
};

/**
 * A surface with a soft light around the cursor that uncovers a hidden layer underneath.
 * On touch screens the light follows your finger and drifts on its own in between.
 * With reduced motion the light rests in the middle.
 */
export default function FlashlightReveal({
  children,
  reveal,
  className = "",
  style,
  size = 180,
  softness = 0.45,
  grow = true,
  wander = true,
  revealLabel,
}: FlashlightRevealProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const top = topRef.current;
    if (!root || !top) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const s = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, r: size, tr: size, last: -1e9 };
    let raf = 0, running = false, visible = false, t0 = 0;

    const write = () => {
      top.style.setProperty("--x", `${(s.x * 100).toFixed(2)}%`);
      top.style.setProperty("--y", `${(s.y * 100).toFixed(2)}%`);
      top.style.setProperty("--r", `${s.r.toFixed(1)}px`);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!t0) t0 = now;
      // Drift along a slow loop when nobody has pointed for a while.
      if (wander && now - s.last > 1800) {
        const t = (now - t0) / 1000;
        s.tx = 0.5 + Math.sin(t * 0.45) * 0.3;
        s.ty = 0.5 + Math.sin(t * 0.7 + 1) * 0.25;
        s.tr = size;
      }
      const ox = s.x, oy = s.y;
      s.x += (s.tx - s.x) * 0.14;
      s.y += (s.ty - s.y) * 0.14;
      if (grow) {
        const speed = Math.hypot(s.x - ox, s.y - oy) * root.clientWidth;
        s.tr = size * (1 + Math.min(0.6, speed / 60));
      }
      s.r += (s.tr - s.r) * 0.1;
      write();
    };
    const start = () => {
      if (running || !visible || reduced) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      s.tx = (e.clientX - r.left) / r.width;
      s.ty = (e.clientY - r.top) / r.height;
      s.last = performance.now();
    };
    write();
    if (!reduced) root.addEventListener("pointermove", onMove);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(root);
    return () => {
      stop();
      io.disconnect();
      root.removeEventListener("pointermove", onMove);
    };
  }, [size, grow, wander]);

  const inner = Math.max(0, Math.min(0.95, 1 - softness));
  const mask = `radial-gradient(circle var(--r, ${size}px) at var(--x, 50%) var(--y, 50%), #000 ${(inner * 100).toFixed(0)}%, transparent 100%)`;

  return (
    <div ref={rootRef} className={className} style={{ position: "relative", overflow: "hidden", touchAction: "pan-y", ...style }}>
      <div>{children}</div>
      <div
        ref={topRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, pointerEvents: "none", WebkitMaskImage: mask, maskImage: mask }}
      >
        {reveal}
      </div>
      {revealLabel ? <p style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", margin: 0 }}>{revealLabel}</p> : null}
    </div>
  );
}
