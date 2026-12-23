"use client";

import { useEffect, useRef } from "react";

type GradientTextProps = {
  text: string;
  className?: string;
  /** Colors the fill flows through. Needs at least 2. */
  colors?: string[];
  /** Seconds for one full cycle through the colors. */
  duration?: number;
  /** Flow direction. */
  direction?: "left" | "right";
};

const DEFAULT_COLORS = ["#ff5f6d", "#ffc371", "#47e5bc", "#4f8cff", "#b06cff"];

export default function GradientText({
  text,
  className = "",
  colors = DEFAULT_COLORS,
  duration = 6,
  direction = "left",
}: GradientTextProps) {
  const ref = useRef<HTMLSpanElement>(null);

  const list = colors.length >= 2 ? colors : DEFAULT_COLORS;
  // Two full copies of the palette, ending on the first color: shifting by exactly
  // one copy (background-position 0% -> 100% at 200% size) loops seamlessly.
  const stops = [...list, ...list, list[0]];
  const gradient = `linear-gradient(90deg, ${stops.join(", ")})`;
  const colorKey = list.join("|");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const frames =
      direction === "left"
        ? [{ backgroundPosition: "0% 0" }, { backgroundPosition: "100% 0" }]
        : [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }];
    const anim = el.animate(frames, {
      duration: Math.max(0.1, duration) * 1000,
      iterations: Infinity,
      easing: "linear",
    });

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) anim.play();
      else anim.pause();
    });
    io.observe(el);

    return () => {
      io.disconnect();
      anim.cancel();
    };
  }, [duration, direction, colorKey]);

  return (
    <span
      ref={ref}
      className={className}
      style={{
        display: "inline-block",
        color: "transparent",
        backgroundImage: gradient,
        backgroundSize: "200% 100%",
        backgroundPosition: "0% 0",
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
      }}
    >
      {text}
    </span>
  );
}
