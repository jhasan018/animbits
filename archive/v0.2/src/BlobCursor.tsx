"use client";

import { useEffect, useId, useRef, useState } from "react";

type BlobCursorProps = {
  /** Blob color. */
  color?: string;
  /** Diameter of the leading blob, in px. */
  size?: number;
  /** Number of blobs in the chain (1–6). Trailing ones get smaller and lag more. */
  count?: number;
  /** 0–1, how quickly the lead blob follows the pointer (lower = more lag). */
  smoothing?: number;
  /** How strongly blobs melt together. 0 = separate circles. */
  gooeyness?: number;
  /** Hide the system cursor while the pointer is over the page. */
  hideCursor?: boolean;
  /** CSS blend mode, e.g. "difference" to invert what's underneath. */
  blendMode?: "normal" | "difference" | "exclusion" | "screen" | "multiply";
  zIndex?: number;
};

export default function BlobCursor({
  color = "#a78bfa",
  size = 44,
  count = 3,
  smoothing = 0.2,
  gooeyness = 1,
  hideCursor = false,
  blendMode = "normal",
  zIndex = 9998,
}: BlobCursorProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const circleRefs = useRef<(SVGCircleElement | null)[]>([]);
  const [enabled, setEnabled] = useState(false);
  const filterId = `nme-goo-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const n = Math.max(1, Math.min(6, Math.round(count)));
  const blur = Math.max(0.01, (size / 5) * gooeyness);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(any-pointer: fine)").matches;
    setEnabled(!reduced && hasMouse);
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    const circles = circleRefs.current.slice(0, n).filter(Boolean) as SVGCircleElement[];
    if (!enabled || !svg || circles.length === 0) return;

    const pointer = { x: -1000, y: -1000 };
    const pos = circles.map(() => ({ x: -1000, y: -1000 }));
    let raf = 0;
    let running = false;
    let seen = false;

    const tick = () => {
      let moving = false;
      for (let i = 0; i < circles.length; i++) {
        // Each blob chases the pointer a little more lazily than the one before it.
        const k = smoothing * Math.pow(0.72, i);
        pos[i].x += (pointer.x - pos[i].x) * k;
        pos[i].y += (pointer.y - pos[i].y) * k;
        if (Math.abs(pointer.x - pos[i].x) > 0.1 || Math.abs(pointer.y - pos[i].y) > 0.1) moving = true;
        circles[i].setAttribute("cx", pos[i].x.toFixed(1));
        circles[i].setAttribute("cy", pos[i].y.toFixed(1));
      }
      if (!moving) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!seen) {
        seen = true;
        pos.forEach((p) => {
          p.x = pointer.x;
          p.y = pointer.y;
        });
      }
      svg.style.opacity = "1";
      kick();
    };
    const onLeave = () => {
      svg.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    const prevCursor = document.documentElement.style.cursor;
    if (hideCursor) document.documentElement.style.cursor = "none";

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      if (hideCursor) document.documentElement.style.cursor = prevCursor;
    };
  }, [enabled, n, smoothing, hideCursor]);

  if (!enabled) return null;
  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      focusable="false"
      style={{
        position: "fixed",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex,
        opacity: 0,
        transition: "opacity 0.3s ease",
        mixBlendMode: blendMode,
        overflow: "visible",
      }}
    >
      <defs>
        {/* Blur, then sharpen the alpha edge: overlapping circles melt into one shape. */}
        <filter id={filterId} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
        </filter>
      </defs>
      <g filter={gooeyness > 0 ? `url(#${filterId})` : undefined} fill={color}>
        {Array.from({ length: n }, (_, i) => (
          <circle
            key={i}
            ref={(el) => {
              circleRefs.current[i] = el;
            }}
            cx={-1000}
            cy={-1000}
            r={(size / 2) * Math.pow(0.78, i)}
          />
        ))}
      </g>
    </svg>
  );
}
