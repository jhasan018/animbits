"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const SR: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", clipPath: "inset(50%)", whiteSpace: "nowrap" };

type ScrollVelocityTextProps = {
  /** What scrolls past. Text or any inline content; it repeats to fill the row. */
  children: ReactNode;
  /** Speed when the page is still, in px per second. */
  speed?: number;
  /** 1 moves left, -1 moves right. Scrolling up reverses it. */
  direction?: 1 | -1;
  /** How strongly scroll speed adds to the marquee's speed. */
  velocityFactor?: number;
  /** Most the row leans while scrolling fast, in degrees (0 = no lean). */
  maxSkew?: number;
  /** Space between repeats. Any CSS length. */
  gap?: string;
  /** Shown between repeats, such as a dot or a star. */
  separator?: ReactNode;
  /** What screen readers hear instead of the content itself. */
  label?: string;
  className?: string;
};

/**
 * A marquee that runs on its own, speeds up as you scroll, reverses when you scroll up, and leans with the speed.
 *
 *   <ScrollVelocityText separator={<span>✳</span>}>Brand · Websites · Motion</ScrollVelocityText>
 */
export default function ScrollVelocityText({
  children,
  speed = 60,
  direction = 1,
  velocityFactor = 0.006,
  maxSkew = 8,
  gap = "0.5em",
  separator,
  label,
  className = "",
}: ScrollVelocityTextProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const unitRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    const unit = unitRef.current;
    if (!root || !track || !unit) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Enough copies to cover the row twice, so wrapping is never visible.
    let unitW = 0;
    const fill = () => {
      unitW = unit.getBoundingClientRect().width;
      if (!unitW) return;
      const need = Math.ceil((root.clientWidth * 2) / unitW) + 1;
      const have = track.children.length;
      for (let i = have; i < need; i++) {
        const c = unit.cloneNode(true) as HTMLElement;
        c.removeAttribute("data-first");
        track.appendChild(c);
      }
      for (let i = track.children.length - 1; i >= need; i--) track.children[i].remove();
    };
    fill();
    const ro = new ResizeObserver(fill);
    ro.observe(root);
    ro.observe(unit);
    if (reduced) return () => ro.disconnect();

    let offset = 0;
    let vel = 0; // smoothed scroll velocity, px/s
    let lastY = window.scrollY;
    let lastT = performance.now();
    let sign = direction;
    let raf = 0;
    let visible = false;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      const y = window.scrollY;
      const instant = dt > 0 ? (y - lastY) / dt : 0;
      lastY = y;
      vel += (instant - vel) * Math.min(1, dt * 8);
      if (Math.abs(vel) > 20) sign = (vel > 0 ? 1 : -1) * direction as 1 | -1;
      const v = speed * (1 + Math.abs(vel) * velocityFactor) * sign;
      offset += v * dt;
      if (unitW) offset = ((offset % unitW) + unitW) % unitW;
      const skew = Math.max(-maxSkew, Math.min(maxSkew, -vel * 0.012 * direction));
      track.style.transform = `translate3d(${-offset}px,0,0) skewX(${skew.toFixed(2)}deg)`;
      raf = visible ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (raf) return;
      lastT = performance.now();
      lastY = window.scrollY;
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden;
      if (visible) start();
    });
    io.observe(root);
    const onVis = () => {
      visible = !document.hidden && root.getBoundingClientRect().bottom > 0 && root.getBoundingClientRect().top < window.innerHeight;
      if (visible) start();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf);
    };
  }, [speed, direction, velocityFactor, maxSkew]);

  return (
    <div ref={rootRef} className={className} style={{ overflow: "hidden", whiteSpace: "nowrap", position: "relative" }}>
      {/* One still, readable copy for screen readers; the moving copies are hidden from them. */}
      <span style={SR}>{label ?? children}</span>
      <div ref={trackRef} aria-hidden="true" style={{ display: "inline-flex", willChange: "transform" }}>
        <span ref={unitRef} data-first="" style={{ display: "inline-flex", alignItems: "center", gap, paddingRight: gap }}>
          <span>{children}</span>
          {separator ? <span>{separator}</span> : null}
        </span>
      </div>
    </div>
  );
}
