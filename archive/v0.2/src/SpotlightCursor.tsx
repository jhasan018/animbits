"use client";

import { useEffect, useRef, useState } from "react";

type SpotlightCursorProps = {
  className?: string;
  /**
   * "glow": a soft light added under the cursor.
   * "flashlight": everything goes dark except a pool of light around the cursor.
   */
  mode?: "glow" | "flashlight";
  /** Light color (glow mode). */
  color?: string;
  /** 0–1, strength of the glow. */
  intensity?: number;
  /** Radius of the light, in px. */
  size?: number;
  /** 0–1, how dark the area outside the light gets (flashlight mode). */
  darkness?: number;
  /** 0–1, how quickly the light follows the cursor (lower = smoother). */
  smoothing?: number;
};

/**
 * Put this inside a positioned section (position: relative). It covers the section
 * and follows the cursor while the cursor is over that section.
 */
export default function SpotlightCursor({
  className = "",
  mode = "glow",
  color = "#ffffff",
  intensity = 0.18,
  size = 380,
  darkness = 0.85,
  smoothing = 0.2,
}: SpotlightCursorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const el = ref.current;
    const host = el?.parentElement;
    if (!enabled || !el || !host) return;

    const paint = (x: number, y: number) => {
      el.style.background =
        mode === "flashlight"
          ? `radial-gradient(${size}px circle at ${x}px ${y}px, transparent 0%, rgba(0,0,0,${darkness * 0.35}) 55%, rgba(0,0,0,${darkness}) 100%)`
          : `radial-gradient(${size}px circle at ${x}px ${y}px, ${color}, transparent 70%)`;
    };

    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let inside = false;
    let visible = true;
    let raf = 0;
    let running = false;

    const tick = () => {
      pos.x += (target.x - pos.x) * smoothing;
      pos.y += (target.y - pos.y) * smoothing;
      paint(pos.x, pos.y);
      if (Math.abs(target.x - pos.x) < 0.1 && Math.abs(target.y - pos.y) < 0.1) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (running || !visible) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const local = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      target.x = p.x;
      target.y = p.y;
      kick();
    };
    const onEnter = (e: PointerEvent) => {
      const p = local(e);
      if (!inside) {
        // Start the light where the cursor came in instead of sliding from the old spot.
        pos.x = target.x = p.x;
        pos.y = target.y = p.y;
        paint(p.x, p.y);
      }
      inside = true;
      el.style.opacity = mode === "flashlight" ? "1" : String(intensity);
    };
    const onLeave = () => {
      inside = false;
      el.style.opacity = "0";
    };

    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerenter", onEnter);
    host.addEventListener("pointerleave", onLeave);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        running = false;
      }
    });
    io.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerenter", onEnter);
      host.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, mode, color, intensity, size, darkness, smoothing]);

  if (!enabled) return null;
  return (
    <div
      ref={ref}
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        opacity: 0,
        transition: "opacity 0.4s ease",
        borderRadius: "inherit",
      }}
    />
  );
}
