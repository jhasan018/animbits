"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type DrawSVGProps = {
  /** An inline <svg> (a signature, an illustration, a logo, a map route). Its stroked shapes are drawn. */
  children: ReactNode;
  /** "inView": draws once when it scrolls into view. "scroll": the drawing follows the scroll, forwards and back. */
  trigger?: "inView" | "scroll";
  /** ms for the whole drawing (inView). */
  duration?: number;
  /** Delay between shapes as a share of each one's time (0 = all at once, 1 = strictly one after another). */
  stagger?: number;
  /** Fade in the fills once the strokes are drawn. */
  fillAfter?: boolean;
  /** For "scroll": how much of the screen height the drawing takes to complete. */
  scrollLength?: number;
  className?: string;
  style?: CSSProperties;
};

const SHAPES = "path,line,polyline,polygon,circle,ellipse,rect";

/**
 * Line drawings, signatures and logos that draw themselves stroke by stroke, either once as they
 * scroll into view or following the scroll. Works on any inline SVG; give its shapes a stroke.
 * Reduced motion shows the finished drawing.
 */
export default function DrawSVG({
  children,
  trigger = "inView",
  duration = 2000,
  stagger = 0.6,
  fillAfter = true,
  scrollLength = 0.8,
  className = "",
  style,
}: DrawSVGProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const shapes = Array.from(root.querySelectorAll<SVGGeometryElement>(SHAPES)).filter((el) => {
      const cs = getComputedStyle(el);
      return cs.stroke !== "none" && cs.strokeWidth !== "0px";
    });
    if (!shapes.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const lens = shapes.map((s) => {
      let L = 0;
      try {
        L = s.getTotalLength();
      } catch {
        L = 0;
      }
      return Math.ceil(L) + 2;
    });
    const fills = shapes.map((s) => getComputedStyle(s).fillOpacity);
    const hasFill = shapes.map((s) => getComputedStyle(s).fill !== "none");
    const total = lens.reduce((a, b) => a + b, 0) || 1;
    // Each shape gets a slice of the timeline proportional to its length; `stagger` controls the overlap.
    let acc = 0;
    const slots = lens.map((L) => {
      const share = L / total;
      const start = (acc / total) * stagger;
      acc += L;
      const len = share * stagger + (1 - stagger);
      return { start, end: Math.min(1, start + len) };
    });

    const paint = (p: number) => {
      shapes.forEach((s, k) => {
        const { start, end } = slots[k];
        const t = Math.max(0, Math.min(1, (p - start) / Math.max(0.0001, end - start)));
        s.style.strokeDasharray = `${lens[k]} ${lens[k]}`;
        s.style.strokeDashoffset = String(lens[k] * (1 - t));
        if (fillAfter && hasFill[k]) s.style.fillOpacity = String(Math.max(0, (p - 0.85) / 0.15) * (parseFloat(fills[k]) || 1));
      });
    };
    paint(0);

    if (trigger === "scroll") {
      let raf = 0;
      const onScroll = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = root.getBoundingClientRect();
          const vh = window.innerHeight;
          // Starts when the top enters the bottom of the screen, done after `scrollLength` screens.
          paint(Math.max(0, Math.min(1, (vh - r.top) / (vh * scrollLength + r.height * 0.5))));
        });
      };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
      };
    }

    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / duration);
          // Ease in-out, like a hand drawing.
          paint(t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
          if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.3 },
    );
    io.observe(root);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [trigger, duration, stagger, fillAfter, scrollLength]);

  return (
    <div ref={ref} className={className} style={style}>
      {children}
    </div>
  );
}
