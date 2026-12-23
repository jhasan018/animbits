"use client";

import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  /** Direction the content travels in from. "none" = fade only. */
  direction?: "up" | "down" | "left" | "right" | "none";
  /** Travel distance, in px. */
  distance?: number;
  /** Seconds the reveal takes. */
  duration?: number;
  /** Seconds to wait once it is in view. */
  delay?: number;
  /** If above 0, reveal each direct child one after another, this many seconds apart. */
  stagger?: number;
  /** 0–1, how much must be visible before it starts. */
  threshold?: number;
  /** Reveal only the first time. */
  once?: boolean;
};

export default function ScrollReveal({
  children,
  className = "",
  direction = "up",
  distance = 32,
  duration = 0.7,
  delay = 0,
  stagger = 0,
  threshold = 0.15,
  once = true,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [instant, setInstant] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInstant(true);
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          if (once) io.disconnect();
        } else if (!once) {
          setShown(false);
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, once]);

  const offset =
    direction === "up"
      ? `translate3d(0, ${distance}px, 0)`
      : direction === "down"
        ? `translate3d(0, ${-distance}px, 0)`
        : direction === "left"
          ? `translate3d(${distance}px, 0, 0)`
          : direction === "right"
            ? `translate3d(${-distance}px, 0, 0)`
            : "none";

  const piece = (i: number): CSSProperties => {
    const d = delay + i * stagger;
    const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
    return {
      opacity: shown ? 1 : 0,
      transform: shown ? "none" : offset,
      transition: instant ? "none" : `opacity ${duration}s ${ease} ${d}s, transform ${duration}s ${ease} ${d}s`,
    };
  };

  if (stagger > 0) {
    return (
      <div ref={ref} className={className}>
        {Children.toArray(children).map((child, i) => (
          <div key={i} style={piece(i)}>
            {child}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div ref={ref} className={className} style={piece(0)}>
      {children}
    </div>
  );
}
