"use client";

import { useEffect, useRef, type ReactNode } from "react";

type ParallaxProps = {
  children: ReactNode;
  className?: string;
  /**
   * How much the content lags behind scrolling. 0 = normal, 0.3 = moves 30% slower (feels further away),
   * negative = moves faster (feels closer).
   */
  speed?: number;
  /** Move vertically (default) or sideways as the page scrolls. */
  axis?: "y" | "x";
  /** 0–1, smoothing of the movement (1 = locked to the scroll, lower = floatier). */
  smoothing?: number;
};

export default function Parallax({ children, className = "", speed = 0.3, axis = "y", smoothing = 0.2 }: ParallaxProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let current = 0;
    let target = 0;
    let raf = 0;
    let running = false;
    let visible = false;

    const measure = () => {
      // The outer box never moves, so its position is a stable reference.
      const r = outer.getBoundingClientRect();
      const fromCenter = r.top + r.height / 2 - window.innerHeight / 2;
      target = -fromCenter * speed;
    };
    const apply = () => {
      inner.style.transform = axis === "y" ? `translate3d(0, ${current.toFixed(2)}px, 0)` : `translate3d(${current.toFixed(2)}px, 0, 0)`;
    };
    const tick = () => {
      current += (target - current) * Math.min(1, smoothing);
      apply();
      if (Math.abs(target - current) > 0.1) raf = requestAnimationFrame(tick);
      else {
        current = target;
        apply();
        running = false;
      }
    };
    const kick = () => {
      if (!visible) return;
      measure();
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    // Start in the right place, without easing in from 0.
    measure();
    current = target;
    apply();

    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", kick);
    // Only track scrolling while the element is near the viewport.
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) kick();
      },
      { rootMargin: "20% 0px" },
    );
    io.observe(outer);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", kick);
      window.removeEventListener("resize", kick);
      inner.style.transform = "";
    };
  }, [speed, axis, smoothing]);

  return (
    <div ref={outerRef} className={className}>
      <div ref={innerRef} style={{ willChange: "transform" }}>
        {children}
      </div>
    </div>
  );
}
