"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type MarqueeProps = {
  children: ReactNode;
  className?: string;
  /** Scroll speed in px per second. */
  speed?: number;
  /** Which way the row moves. */
  direction?: "left" | "right";
  /** Pause while the pointer is over the row. */
  pauseOnHover?: boolean;
  /** Space between items (and between repeats), in px. */
  gap?: number;
  /** Fade the left and right edges out. */
  fade?: boolean;
};

export default function Marquee({
  children,
  className = "",
  speed = 60,
  direction = "left",
  pauseOnHover = true,
  gap = 32,
  fade = true,
}: MarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLDivElement>(null);
  const [copies, setCopies] = useState(2);
  const [copyWidth, setCopyWidth] = useState(0);
  const [reduced, setReduced] = useState(false);

  // Measure one copy and work out how many repeats fill the row without a gap.
  useEffect(() => {
    const root = rootRef.current;
    const first = firstRef.current;
    if (!root || !first) return;
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const measure = () => {
      const w = first.offsetWidth;
      setCopyWidth(w);
      if (w > 0) setCopies(Math.max(2, Math.ceil(root.offsetWidth / w) + 1));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(first);
    measure();
    return () => ro.disconnect();
  }, []);

  // Repeats are visual only: hide them from screen readers and keyboard focus.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    Array.from(track.children).forEach((el, i) => {
      if (i > 0) (el as HTMLElement & { inert: boolean }).inert = true;
    });
  }, [copies, reduced]);

  useEffect(() => {
    const root = rootRef.current;
    const track = trackRef.current;
    if (!root || !track || reduced || copyWidth <= 0 || typeof track.animate !== "function") return;

    // Slide by exactly one copy, then loop: the next copy is in the same spot, so it's seamless.
    const from = direction === "left" ? 0 : -copyWidth;
    const to = direction === "left" ? -copyWidth : 0;
    const anim = track.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], {
      duration: (copyWidth / Math.max(1, speed)) * 1000,
      iterations: Infinity,
      easing: "linear",
    });

    let hovered = false;
    let visible = true;
    const sync = () => (visible && !hovered ? anim.play() : anim.pause());
    const onEnter = () => {
      hovered = pauseOnHover;
      sync();
    };
    const onLeave = () => {
      hovered = false;
      sync();
    };
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    // Also pause while keyboard focus is inside (lets people read and tab through).
    root.addEventListener("focusin", onEnter);
    root.addEventListener("focusout", onLeave);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    io.observe(root);

    return () => {
      io.disconnect();
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("focusin", onEnter);
      root.removeEventListener("focusout", onLeave);
      anim.cancel();
    };
  }, [copyWidth, speed, direction, pauseOnHover, reduced]);

  const mask = fade && !reduced ? "linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)" : undefined;

  return (
    <div
      ref={rootRef}
      className={className}
      style={{ overflowX: reduced ? "auto" : "hidden", overflowY: "hidden", WebkitMaskImage: mask, maskImage: mask }}
    >
      <div ref={trackRef} style={{ display: "flex", width: "max-content", willChange: reduced ? undefined : "transform" }}>
        {Array.from({ length: reduced ? 1 : copies }, (_, i) => (
          <div
            key={i}
            ref={i === 0 ? firstRef : undefined}
            aria-hidden={i > 0 ? true : undefined}
            style={{ display: "flex", alignItems: "center", gap, paddingRight: gap, flexShrink: 0 }}
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
