"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type TiltCardProps = {
  children: ReactNode;
  /** Classes for the card itself (background, radius, padding…). */
  className?: string;
  /** Inline styles for the card itself. */
  style?: CSSProperties;
  /** Max tilt in degrees. */
  maxTilt?: number;
  /** Scale while hovered (1 = none). */
  scale?: number;
  /** Perspective distance in px (lower = more dramatic). */
  perspective?: number;
  /** Show a moving glare highlight. */
  glare?: boolean;
  /** 0–1, brightness of the glare. */
  glareOpacity?: number;
  /** 0–1, how quickly the card follows the cursor (lower = smoother). */
  smoothing?: number;
};

export default function TiltCard({
  children,
  className = "",
  style,
  maxTilt = 12,
  scale = 1.03,
  perspective = 900,
  glare = true,
  glareOpacity = 0.3,
  smoothing = 0.14,
}: TiltCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const card = cardRef.current;
    if (!root || !card) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const glareEl = glareRef.current;

    // rx/ry: rotation, s: scale, gx/gy: glare position (%), go: glare opacity
    const cur = { rx: 0, ry: 0, s: 1, gx: 50, gy: 50, go: 0 };
    const tgt = { ...cur };
    let raf = 0;
    let running = false;

    const apply = () => {
      card.style.transform = `rotateX(${cur.rx.toFixed(2)}deg) rotateY(${cur.ry.toFixed(2)}deg) scale(${cur.s.toFixed(4)})`;
      if (glareEl) {
        glareEl.style.opacity = cur.go.toFixed(3);
        glareEl.style.background = `radial-gradient(circle at ${cur.gx.toFixed(1)}% ${cur.gy.toFixed(1)}%, rgba(255,255,255,${glareOpacity}), transparent 60%)`;
      }
    };
    const tick = () => {
      let moving = false;
      for (const k of Object.keys(cur) as (keyof typeof cur)[]) {
        cur[k] += (tgt[k] - cur[k]) * smoothing;
        if (Math.abs(tgt[k] - cur[k]) > 0.01) moving = true;
      }
      apply();
      if (moving) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const kick = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      // Measure the wrapper: it doesn't tilt, so the math stays stable.
      const r = root.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      tgt.ry = (px - 0.5) * 2 * maxTilt;
      tgt.rx = -(py - 0.5) * 2 * maxTilt;
      tgt.s = scale;
      tgt.gx = px * 100;
      tgt.gy = py * 100;
      tgt.go = 1;
      kick();
    };
    const onLeave = () => {
      tgt.rx = tgt.ry = 0;
      tgt.s = 1;
      tgt.go = 0;
      kick();
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      card.style.transform = "";
    };
  }, [maxTilt, scale, smoothing, glareOpacity]);

  return (
    <div ref={rootRef} style={{ perspective, display: "block" }}>
      <div
        ref={cardRef}
        className={className}
        style={{ ...style, position: "relative", transformStyle: "preserve-3d", willChange: "transform" }}
      >
        {children}
        {glare ? (
          <div
            ref={glareRef}
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "inherit",
              pointerEvents: "none",
              opacity: 0,
              mixBlendMode: "soft-light",
            }}
          />
        ) : null}
      </div>
    </div>
  );
}
