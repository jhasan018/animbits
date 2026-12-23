"use client";

import { useEffect, useRef, type ReactNode } from "react";

type MagneticButtonProps = {
  /** The button, link or anything else to pull toward the cursor. */
  children: ReactNode;
  className?: string;
  /** 0–1, how far the child follows the cursor (0.3 = 30% of the cursor's offset). */
  strength?: number;
  /** Extra reach in px around the element where the pull starts. */
  radius?: number;
  /** 0–1, how quickly it moves (lower = smoother, floatier). */
  smoothing?: number;
  /** Max travel in px, so big elements don't fly off. */
  maxOffset?: number;
};

export default function MagneticButton({
  children,
  className = "",
  strength = 0.35,
  radius = 80,
  smoothing = 0.18,
  maxOffset = 40,
}: MagneticButtonProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const inner = innerRef.current;
    if (!root || !inner) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const target = { x: 0, y: 0 };
    const pos = { x: 0, y: 0 };
    let raf = 0;
    let running = false;
    let visible = true;

    const clamp = (v: number) => Math.max(-maxOffset, Math.min(maxOffset, v));

    const tick = () => {
      pos.x += (target.x - pos.x) * smoothing;
      pos.y += (target.y - pos.y) * smoothing;
      inner.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
      // Stop the loop once it has settled; the next pointer move restarts it.
      if (Math.abs(target.x - pos.x) < 0.05 && Math.abs(target.y - pos.y) < 0.05) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (!visible || e.pointerType === "touch") return;
      // Measure the wrapper (which doesn't move), not the moving child.
      const r = root.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const inside =
        Math.abs(dx) <= r.width / 2 + radius && Math.abs(dy) <= r.height / 2 + radius;
      const nx = inside ? clamp(dx * strength) : 0;
      const ny = inside ? clamp(dy * strength) : 0;
      if (nx !== target.x || ny !== target.y) {
        target.x = nx;
        target.y = ny;
        kick();
      }
    };
    const onLeaveWindow = () => {
      target.x = 0;
      target.y = 0;
      kick();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) onLeaveWindow();
    });
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      inner.style.transform = "";
    };
  }, [strength, radius, smoothing, maxOffset]);

  return (
    <div ref={rootRef} className={className} style={{ display: "inline-block" }}>
      <div ref={innerRef} style={{ display: "inline-block", willChange: "transform" }}>
        {children}
      </div>
    </div>
  );
}
