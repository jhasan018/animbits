"use client";

import { useEffect, useRef } from "react";

type ShinyTextProps = {
  text: string;
  className?: string;
  /** Base text color. */
  color?: string;
  /** Color of the sweeping sheen. */
  shineColor?: string;
  /** Seconds for one sweep across the text. */
  duration?: number;
  /** Seconds to wait between sweeps. */
  pause?: number;
  /** Width of the sheen as a fraction of the text width (0–1). */
  width?: number;
  /** Angle of the sheen in degrees. */
  angle?: number;
  /** Add a holographic-foil rainbow that shifts with the cursor and over time. */
  holographic?: boolean;
  /** 0–1, strength of the holographic rainbow. */
  holoIntensity?: number;
  /** The foil tilts with the cursor position (holographic only). */
  followCursor?: boolean;
};

export default function ShinyText({
  text,
  className = "",
  color = "#a1a1aa",
  shineColor = "#ffffff",
  duration = 2.5,
  pause = 1,
  width = 0.25,
  angle = 110,
  holographic = true,
  holoIntensity = 0.55,
  followCursor = true,
}: ShinyTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  // Layer 1: the sheen band (3x wide so it starts and ends fully off the text).
  const half = Math.max(0.5, (width * 100) / 3 / 2);
  const sheen = `linear-gradient(${angle}deg, transparent 0%, transparent ${50 - half}%, ${shineColor} 50%, transparent ${50 + half}%, transparent 100%)`;
  // Layer 2: foil rainbow, semi-transparent so the base color shows through.
  const a = Math.max(0, Math.min(1, holoIntensity));
  const hues = [0, 45, 90, 160, 210, 270, 320, 360]
    .map((h, i) => `hsla(${h}, 95%, 68%, ${a}) ${(i / 7) * 100}%`)
    .join(", ");
  const holo = `linear-gradient(${angle - 45}deg, ${hues})`;
  // Layer 3: base color.
  const base = `linear-gradient(${color}, ${color})`;
  const layers = holographic ? `${sheen}, ${holo}, ${base}` : `${sheen}, ${base}`;
  const sizes = holographic ? "300% 100%, 250% 250%, 100% 100%" : "300% 100%, 100% 100%";

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const setPos = (sheenPos: number, hx: number, hy: number) => {
      el.style.backgroundPosition = holographic
        ? `${sheenPos.toFixed(2)}% 0, ${hx.toFixed(2)}% ${hy.toFixed(2)}%, 0 0`
        : `${sheenPos.toFixed(2)}% 0, 0 0`;
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPos(100, 30, 50);
      return;
    }

    const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      // Like tilting a foil card: the rainbow slides as the cursor moves across the screen.
      tilt.tx = (e.clientX / window.innerWidth) * 2 - 1;
      tilt.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    if (holographic && followCursor) window.addEventListener("pointermove", onMove, { passive: true });

    const total = Math.max(0.01, duration + pause);
    let raf = 0;
    let running = false;
    let elapsed = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      const cyc = elapsed % total;
      // Sheen sweeps left -> right (100% -> 0% at 300% size), then waits off-screen.
      const sheenPos = cyc < duration ? 100 - (cyc / duration) * 100 : 0;
      tilt.x += (tilt.tx - tilt.x) * Math.min(1, dt * 4);
      tilt.y += (tilt.ty - tilt.y) * Math.min(1, dt * 4);
      const hx = 50 + Math.sin(elapsed * 0.4) * 20 + tilt.x * 45;
      const hy = 50 + Math.cos(elapsed * 0.3) * 20 + tilt.y * 45;
      setPos(sheenPos, hx, hy);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(el);

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [duration, pause, holographic, followCursor]);

  return (
    <span
      ref={ref}
      className={className}
      style={{
        display: "inline-block",
        color: "transparent",
        backgroundImage: layers,
        backgroundSize: sizes,
        backgroundPosition: holographic ? "100% 0, 50% 50%, 0 0" : "100% 0, 0 0",
        backgroundRepeat: "no-repeat",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
      }}
    >
      {text}
    </span>
  );
}
