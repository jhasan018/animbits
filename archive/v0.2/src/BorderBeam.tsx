"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type BorderBeamProps = {
  className?: string;
  /** Beam color. */
  color?: string;
  /** Color at the tail of the beam (defaults to the beam color). */
  colorTo?: string;
  /** Seconds per lap. */
  duration?: number;
  /** Beam length, as degrees of the lap (0–360). */
  length?: number;
  /** Border thickness, in px. */
  borderWidth?: number;
  /** Run counterclockwise. */
  reverse?: boolean;
  /** Seconds to wait before the first lap. */
  delay?: number;
};

/**
 * Put this inside a positioned card (position: relative) with a border-radius.
 * It draws a light that travels around the card's border.
 */
export default function BorderBeam({
  className = "",
  color = "#a78bfa",
  colorTo,
  duration = 6,
  length = 70,
  borderWidth = 1.5,
  reverse = false,
  delay = 0,
}: BorderBeamProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  // Decorative: render nothing for reduced-motion users.
  useEffect(() => {
    setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const ring = ringRef.current;
    const spin = spinRef.current;
    if (!enabled || !ring || !spin || typeof spin.animate !== "function") return;
    const turn = reverse ? -360 : 360;
    const anim = spin.animate(
      [{ transform: "translate(-50%, -50%) rotate(0deg)" }, { transform: `translate(-50%, -50%) rotate(${turn}deg)` }],
      { duration: Math.max(0.1, duration) * 1000, iterations: Infinity, easing: "linear", delay: delay * 1000 },
    );
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? anim.play() : anim.pause()));
    io.observe(ring);
    return () => {
      io.disconnect();
      anim.cancel();
    };
  }, [enabled, duration, reverse, delay]);

  if (!enabled) return null;

  const tail = colorTo ?? color;
  const len = Math.max(5, Math.min(360, length));
  const startDeg = 360 - len;
  // Fade in from transparent to the tail color, brightest at the head; the head leads the spin.
  const beam = reverse
    ? `conic-gradient(from 0deg, ${color} 0deg, ${tail} ${(len * 0.6).toFixed(1)}deg, transparent ${len.toFixed(1)}deg)`
    : `conic-gradient(from 0deg, transparent ${startDeg.toFixed(1)}deg, ${tail} ${(startDeg + len * 0.4).toFixed(1)}deg, ${color} 360deg)`;
  const ring: CSSProperties = {
    position: "absolute",
    inset: 0,
    borderRadius: "inherit",
    padding: borderWidth,
    pointerEvents: "none",
    overflow: "hidden",
    // Only the border-width ring of this layer is visible.
    WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
    WebkitMaskComposite: "xor",
    mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
  };

  return (
    <div ref={ringRef} className={className} aria-hidden="true" style={ring}>
      {/* A big rotating cone of light; the ring mask shows only where it crosses the border. */}
      <div
        ref={spinRef}
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: "max(300%, 600px)",
          aspectRatio: "1",
          transform: "translate(-50%, -50%)",
          background: beam,
        }}
      />
    </div>
  );
}
