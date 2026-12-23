"use client";

import { useEffect, useRef } from "react";

type TextPressureProps = {
  text: string;
  /** Put the variable font's className here, plus size/color classes. */
  className?: string;
  /** Font weight far from the cursor / right under it. */
  minWeight?: number;
  maxWeight?: number;
  /** Font width (wdth axis) far from the cursor / right under it. */
  minWidth?: number;
  maxWidth?: number;
  /** How far (px) from the cursor letters start to react. */
  radius?: number;
  /** 0–1, how quickly letters follow the cursor (lower = smoother). */
  smoothing?: number;
};

export default function TextPressure({
  text,
  className = "",
  minWeight = 100,
  maxWeight = 900,
  minWidth = 50,
  maxWidth = 150,
  radius = 300,
  smoothing = 0.15,
}: TextPressureProps) {
  const charsRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const chars = charsRef.current.filter(Boolean) as HTMLSpanElement[];
    const setAxes = (el: HTMLSpanElement, t: number) => {
      const wght = minWeight + (maxWeight - minWeight) * t;
      const wdth = minWidth + (maxWidth - minWidth) * t;
      el.style.fontVariationSettings = `'wght' ${wght.toFixed(0)}, 'wdth' ${wdth.toFixed(0)}`;
    };

    // Reduced motion: show a calm, readable middle weight and stop.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      chars.forEach((el) => setAxes(el, 0.5));
      return;
    }

    const target = { x: -1e5, y: -1e5 };
    const pos = { x: -1e5, y: -1e5 };
    let seen = false;

    const onMove = (e: PointerEvent) => {
      target.x = e.clientX;
      target.y = e.clientY;
      if (!seen) {
        pos.x = target.x;
        pos.y = target.y;
        seen = true;
      }
    };
    const onLeave = () => {
      target.x = -1e5;
      target.y = -1e5;
    };

    window.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);

    let raf = 0;
    const tick = () => {
      pos.x += (target.x - pos.x) * smoothing;
      pos.y += (target.y - pos.y) * smoothing;
      for (const el of chars) {
        const r = el.getBoundingClientRect();
        const d = Math.hypot(pos.x - (r.left + r.width / 2), pos.y - (r.top + r.height / 2));
        const t = Math.max(0, 1 - d / radius);
        setAxes(el, t * t * (3 - 2 * t)); // smoothstep easing
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [text, minWeight, maxWeight, minWidth, maxWidth, radius, smoothing]);

  return (
    <span className={className} aria-label={text} role="text" style={{ display: "inline-block", whiteSpace: "nowrap" }}>
      {Array.from(text).map((ch, i) => (
        <span
          key={i}
          aria-hidden="true"
          ref={(el) => {
            charsRef.current[i] = el;
          }}
          style={{
            display: "inline-block",
            fontVariationSettings: `'wght' ${minWeight}, 'wdth' ${minWidth}`,
          }}
        >
          {ch === " " ? " " : ch}
        </span>
      ))}
    </span>
  );
}
