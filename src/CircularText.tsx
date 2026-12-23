"use client";

import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";

type CircularTextProps = {
  /** The text that runs around the circle. Repeat it with separators to fill the ring, e.g. "Scroll down · Scroll down · ". */
  text: string;
  /** Something in the middle: an arrow, a logo, a play icon. */
  children?: ReactNode;
  /** Diameter in px. */
  size?: number;
  /** Degrees per second while idle. Negative turns the other way. */
  speed?: number;
  /** How much scrolling speeds it up (0 = not at all). */
  scrollBoost?: number;
  /** Font size as a share of the diameter. */
  fontScale?: number;
  className?: string;
  style?: CSSProperties;
  /** Class for the text (font, weight, color). */
  textClassName?: string;
};

/**
 * A round text badge ("Scroll down · Since 2019 ·") that turns slowly and spins faster while the page scrolls.
 * The text is spaced to fill the circle exactly. It stops turning with reduced motion and off-screen.
 */
export default function CircularText({
  text,
  children,
  size = 140,
  speed = 18,
  scrollBoost = 1,
  fontScale = 0.105,
  className = "",
  style,
  textClassName = "",
}: CircularTextProps) {
  const ref = useRef<SVGSVGElement>(null);
  const textRef = useRef<SVGTextElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = `ab-ct-${useId().replace(/:/g, "")}`;
  const fs = size * fontScale;
  const r = size / 2 - fs * 0.9; // the text's baseline circle
  const circumference = 2 * Math.PI * r;

  // Fit the text to the circle by scaling its size, not by adding space between letters:
  // extra letter spacing would pull Bangla and other joined scripts apart.
  useEffect(() => {
    const t = textRef.current;
    if (!t) return;
    const fit = () => {
      // Measure the shaped width on a canvas: SVG's own measure is unreliable for joined scripts.
      const cs = getComputedStyle(t);
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      const len = ctx.measureText(text).width;
      // Within limits, so a very short or long text stays readable: repeat a short text instead.
      if (len > 0) t.style.fontSize = `${fs * Math.max(0.55, Math.min(1.6, (circumference - 2) / len))}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
  }, [text, fs, circumference]);

  useEffect(() => {
    const svg = ref.current, root = rootRef.current;
    if (!svg || !root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let angle = 0, boost = 0, lastY = window.scrollY, last = 0, raf = 0, visible = false;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const y = window.scrollY;
      // Scroll speed in px per second, eased so the spin winds down smoothly.
      const v = dt ? (y - lastY) / dt : 0;
      lastY = y;
      boost += (v * 0.25 * scrollBoost - boost) * Math.min(1, dt * 6);
      angle = (angle + (speed + boost) * dt) % 360;
      svg.style.transform = `rotate(${angle.toFixed(2)}deg)`;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      lastY = window.scrollY;
      if (visible) raf = requestAnimationFrame(tick);
    });
    io.observe(root);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [speed, scrollBoost]);

  return (
    <div ref={rootRef} className={className} role="img" aria-label={text.trim()} style={{ position: "relative", width: size, height: size, display: "inline-grid", placeItems: "center", ...style }}>
      <svg ref={ref} viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true" style={{ position: "absolute", inset: 0, overflow: "visible", willChange: "transform" }}>
        <defs>
          <path id={id} d={`M ${size / 2},${size / 2} m -${r},0 a ${r},${r} 0 1,1 ${r * 2},0 a ${r},${r} 0 1,1 -${r * 2},0`} />
        </defs>
        <text ref={textRef} className={textClassName} style={{ fontSize: fs, fill: "currentColor", fontWeight: 700 }}>
          <textPath href={`#${id}`}>
            {text}
          </textPath>
        </text>
      </svg>
      {children ? <div style={{ position: "relative" }}>{children}</div> : null}
    </div>
  );
}
