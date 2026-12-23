"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type SpotlightCardProps = {
  children: ReactNode;
  /** Classes for the card (background, radius, padding…). Give it a border-radius for rounded light. */
  className?: string;
  style?: CSSProperties;
  /** Light color. */
  color?: string;
  /** Radius of the light, in px. */
  size?: number;
  /** 0–1, strength of the light on the card's background. */
  intensity?: number;
  /** Width of the lit border, in px. */
  borderWidth?: number;
};

const ringMask: CSSProperties = {
  // Keep only the padding area of this layer: a ring the width of the border.
  WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
  WebkitMaskComposite: "xor",
  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
};

export default function SpotlightCard({
  children,
  className = "",
  style,
  color = "#a78bfa",
  size = 320,
  intensity = 0.18,
  borderWidth = 1,
}: SpotlightCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Only CSS variables change on move; the browser does the rest. No animation loop needed.
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      root.style.setProperty("--nme-x", `${e.clientX - r.left}px`);
      root.style.setProperty("--nme-y", `${e.clientY - r.top}px`);
    };
    const onEnter = (e: PointerEvent) => {
      onMove(e);
      root.style.setProperty("--nme-o", "1");
    };
    const onLeave = () => root.style.setProperty("--nme-o", "0");
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const light = (alpha: number) =>
    `radial-gradient(${size}px circle at var(--nme-x, 50%) var(--nme-y, 50%), color-mix(in srgb, ${color} ${Math.round(alpha * 100)}%, transparent), transparent 70%)`;

  const layer: CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: "inherit",
    pointerEvents: "none",
    opacity: "var(--nme-o, 0)" as unknown as number,
    transition: "opacity 0.35s ease",
  };

  return (
    <div ref={rootRef} className={className} style={{ ...style, position: "relative", isolation: "isolate" }}>
      <div aria-hidden="true" style={{ ...layer, zIndex: -1, background: light(intensity) }} />
      <div style={{ position: "relative" }}>{children}</div>
      <div
        aria-hidden="true"
        style={{ ...layer, ...ringMask, padding: borderWidth, background: light(1) }}
      />
    </div>
  );
}
