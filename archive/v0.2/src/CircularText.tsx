"use client";

import { useEffect, useRef, type ReactNode } from "react";

type CircularTextProps = {
  /** Text laid around the circle. Add a separator like " • " at the end so it joins up nicely. */
  text: string;
  className?: string;
  /** Diameter of the circle, in px. */
  size?: number;
  /** Seconds per full turn at normal speed. */
  duration?: number;
  /** Speed multiplier while hovered (1 = no change, 0 = stop). */
  hoverSpeed?: number;
  /** Spin direction. */
  direction?: "clockwise" | "counterclockwise";
  /** Optional content in the middle, such as an icon or logo. */
  children?: ReactNode;
};

export default function CircularText({
  text,
  className = "",
  size = 200,
  duration = 20,
  hoverSpeed = 4,
  direction = "clockwise",
  children,
}: CircularTextProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const chars = Array.from(text);

  useEffect(() => {
    const root = rootRef.current;
    const ring = ringRef.current;
    if (!root || !ring) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const sign = direction === "clockwise" ? 1 : -1;
    const baseDegPerMs = 360 / (Math.max(0.1, duration) * 1000);
    let angle = 0;
    let speed = 1;
    let targetSpeed = 1;
    let last = 0;
    let raf = 0;
    let running = false;

    const tick = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      speed += (targetSpeed - speed) * Math.min(1, dt * 0.005); // ease toward hover speed
      angle = (angle + sign * baseDegPerMs * speed * dt) % 360;
      ring.style.transform = `rotate(${angle}deg)`;
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const onEnter = () => (targetSpeed = hoverSpeed);
    const onLeave = () => (targetSpeed = 1);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);

    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(root);

    return () => {
      stop();
      io.disconnect();
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, [duration, hoverSpeed, direction]);

  const step = 360 / Math.max(1, chars.length);

  return (
    <div
      ref={rootRef}
      className={className}
      aria-label={text}
      role="img"
      style={{ position: "relative", width: size, height: size, borderRadius: "50%", display: "inline-block" }}
    >
      <div ref={ringRef} aria-hidden="true" style={{ position: "absolute", inset: 0, willChange: "transform" }}>
        {chars.map((ch, i) => (
          <span
            key={i}
            style={{
              position: "absolute",
              left: "50%",
              top: 0,
              height: "50%",
              transformOrigin: "50% 100%",
              transform: `translateX(-50%) rotate(${i * step}deg)`,
              whiteSpace: "pre",
              lineHeight: 1,
            }}
          >
            {ch}
          </span>
        ))}
      </div>
      {children ? (
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>{children}</div>
      ) : null}
    </div>
  );
}
