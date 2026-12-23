"use client";

import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type HorizontalScrollProps = {
  /** The panels, left to right. Any elements; give them a width (e.g. 80vw or 420px). */
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Class for the moving row (gap, padding, alignment). */
  trackClassName?: string;
  /** Space between panels (any CSS length). */
  gap?: string;
  /** 0–1: how much the row eases after the scroll (0 = locked to the scrollbar). */
  smooth?: number;
  /** Show a progress line at the bottom. */
  progress?: boolean;
  progressColor?: string;
  /**
   * On phones and narrow screens: "swipe" uses a native sideways swipe with snap points,
   * "scroll" keeps the pinned scroll-to-move behavior.
   */
  mobile?: "swipe" | "scroll";
  /** Width below which `mobile` applies, in px. */
  breakpoint?: number;
  /** Called with 0–1 as the row moves. */
  onProgress?: (p: number) => void;
  /** Accessible name for the row. */
  label?: string;
};

/**
 * A pinned section where scrolling down moves a row of panels sideways: a process, a timeline or a gallery.
 * The page keeps its normal scrollbar; tabbing to a panel scrolls it into view.
 * On phones it turns into a native swipe row with snap points.
 */
export default function HorizontalScroll({
  children,
  className = "",
  style,
  trackClassName = "",
  gap = "24px",
  smooth = 0.12,
  progress = true,
  progressColor = "currentColor",
  mobile = "swipe",
  breakpoint = 760,
  onProgress,
  label = "Scroll sideways",
}: HorizontalScrollProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(onProgress);
  progressRef.current = onProgress;
  const [swipe, setSwipe] = useState(false);

  useEffect(() => {
    if (mobile !== "swipe") return;
    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const on = () => setSwipe(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [mobile, breakpoint]);

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (swipe) {
      section.style.height = "";
      track.style.transform = "";
      const onScroll = () => {
        const max = track.scrollWidth - track.clientWidth;
        const p = max > 0 ? track.scrollLeft / max : 0;
        if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
        progressRef.current?.(p);
      };
      track.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
      return () => track.removeEventListener("scroll", onScroll);
    }

    let dist = 0; // how far the row travels, px
    let x = 0;
    let target = 0;
    let raf = 0;
    let running = false;

    const measure = () => {
      dist = Math.max(0, track.scrollWidth - window.innerWidth);
      // The section is as tall as the viewport plus the sideways distance, so one px down = one px sideways.
      section.style.height = `${window.innerHeight + dist}px`;
      read();
      x = target;
      paint();
    };
    const read = () => {
      const top = section.getBoundingClientRect().top;
      target = Math.min(dist, Math.max(0, -top));
    };
    const paint = () => {
      track.style.transform = `translate3d(${-x.toFixed(2)}px,0,0)`;
      const p = dist ? x / dist : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      progressRef.current?.(p);
    };
    const loop = () => {
      const k = reduced ? 1 : 1 - Math.min(0.95, Math.max(0, smooth));
      x += (target - x) * k;
      if (Math.abs(target - x) < 0.3) x = target;
      paint();
      if (x !== target) raf = requestAnimationFrame(loop);
      else running = false;
    };
    const onScroll = () => {
      read();
      if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };
    // Tabbing to a panel that's off to the side: scroll the page so it slides into view.
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as Element).closest<HTMLElement>("[data-ab-hs-panel]");
      if (!el) return;
      const left = el.offsetLeft;
      const want = Math.min(dist, Math.max(0, left - (window.innerWidth - el.offsetWidth) / 2));
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: sectionTop + want, behavior: reduced ? "auto" : "smooth" });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("focusin", onFocus);
    document.fonts?.ready.then(measure);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", onScroll);
      track.removeEventListener("focusin", onFocus);
      section.style.height = "";
      track.style.transform = "";
    };
  }, [swipe, smooth]);

  const panels = Children.toArray(children).map((c, i) => (
    <div key={i} data-ab-hs-panel="" style={{ flex: "none", scrollSnapAlign: swipe ? "start" : undefined }}>
      {c}
    </div>
  ));

  return (
    <section ref={sectionRef} className={className} aria-label={label} style={{ position: "relative", ...style }}>
      <div
        style={
          swipe
            ? { position: "relative" }
            : { position: "sticky", top: 0, height: "100vh", overflow: "clip", display: "flex", alignItems: "center" }
        }
      >
        <div
          ref={trackRef}
          className={trackClassName}
          style={{
            display: "flex",
            gap,
            willChange: swipe ? undefined : "transform",
            ...(swipe
              ? { overflowX: "auto", scrollSnapType: "x mandatory", scrollPaddingInline: "16px", padding: "0 16px", scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }
              : { paddingInline: "max(24px, 5vw)", width: "max-content" }),
          }}
        >
          {panels}
        </div>
        {progress ? (
          <div
            aria-hidden="true"
            style={{ position: "absolute", left: "max(24px, 5vw)", right: "max(24px, 5vw)", bottom: swipe ? -14 : 28, height: 2, background: "rgba(127,127,127,.25)", overflow: "hidden" }}
          >
            <div ref={barRef} style={{ height: "100%", background: progressColor, transformOrigin: "0 50%", transform: "scaleX(0)" }} />
          </div>
        ) : null}
      </div>
    </section>
  );
}
