"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type CurtainFooterProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Background of the footer. */
  background?: string;
  /** How far the footer content trails behind as it's uncovered (0 = none, 0.4 = a lot). */
  parallax?: number;
  /** Darken the footer while it's still mostly covered, 0–1. */
  shade?: number;
};

/**
 * A footer that waits underneath the page: as you reach the end, the page lifts away like a curtain
 * and uncovers it, its content drifting into place.
 *
 * Put it last on the page, as a direct child of the element that holds your sections (usually <body>
 * or your main layout wrapper). The sections above it need a background color so they cover it.
 * A footer taller than the screen simply scrolls in as normal.
 */
export default function CurtainFooter({
  children,
  className = "",
  style,
  background = "#111111",
  parallax = 0.3,
  shade = 0.6,
}: CurtainFooterProps) {
  const markRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(false);

  useEffect(() => {
    const mark = markRef.current;
    const foot = footRef.current;
    const inner = innerRef.current;
    if (!mark || !foot || !inner) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let h = 0;

    const paint = () => {
      raf = 0;
      // The marker sits where the footer would start in normal flow; it rises from the bottom of the screen.
      const top = mark.getBoundingClientRect().top;
      const shown = Math.min(1, Math.max(0, (window.innerHeight - top) / Math.max(1, h)));
      if (!reduced) inner.style.transform = `translate3d(0, ${(-(1 - shown) * h * parallax).toFixed(1)}px, 0)`;
      if (shadeRef.current) shadeRef.current.style.opacity = ((1 - shown) * shade).toFixed(3);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const measure = () => {
      h = foot.offsetHeight;
      setTall(h > window.innerHeight);
      onScroll();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(foot);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      inner.style.transform = "";
    };
  }, [parallax, shade]);

  return (
    <>
      <div ref={markRef} aria-hidden="true" style={{ height: 0 }} />
      <footer
        ref={footRef}
        className={className}
        style={{
          // Stuck to the bottom of the screen and painted behind the sections above it.
          position: tall ? "relative" : "sticky",
          bottom: 0,
          zIndex: -1,
          background,
          overflow: "hidden",
          ...style,
        }}
      >
        <div ref={innerRef} style={{ willChange: "transform" }}>
          {children}
        </div>
        <div ref={shadeRef} aria-hidden="true" style={{ position: "absolute", inset: 0, background: "#000", pointerEvents: "none", opacity: 0 }} />
      </footer>
    </>
  );
}
