"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type ImageTrailProps = {
  /** Pictures shown in turn along the cursor's path. */
  images: string[];
  /** Content shown on top (a heading, a call to action). The trail runs behind it. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Width of each picture, in px. Height follows `aspect`. */
  size?: number;
  aspect?: string;
  /** Distance the cursor must travel before the next picture appears, in px. */
  spacing?: number;
  /** How long each picture stays, in ms. */
  life?: number;
  /** How pictures leave: fade and shrink, drop away, or fall back into the distance. */
  variant?: "fade" | "drop" | "depth";
  /** Max random turn of each picture, in degrees. */
  rotate?: number;
  /** Corner radius, in px. */
  radius?: number;
  /** On touch screens (no cursor), draw a trail along a slow loop by itself while in view. */
  autoplayOnTouch?: boolean;
};

/**
 * Pictures that appear one after another along the cursor's path and fade away behind it.
 * A studio-hero favourite. Decorative: the pictures are hidden from screen readers, and
 * nothing appears with reduced motion.
 */
export default function ImageTrail({
  images,
  children,
  className = "",
  style,
  size = 220,
  aspect = "4 / 5",
  spacing = 90,
  life = 1000,
  variant = "fade",
  rotate = 8,
  radius = 8,
  autoplayOnTouch = true,
}: ImageTrailProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const key = images.join("|");

  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer || !images.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Warm the cache so the first pictures don't pop in late.
    images.forEach((src) => {
      const im = new Image();
      im.src = src;
    });

    // A small pool of <img> elements, reused in turn.
    const POOL = Math.max(8, Math.ceil((life / 1000) * 14));
    const pool = Array.from({ length: POOL }, () => {
      const im = document.createElement("img");
      im.alt = "";
      im.decoding = "async";
      im.draggable = false;
      im.style.cssText = `position:absolute;left:0;top:0;width:${size}px;aspect-ratio:${aspect};object-fit:cover;border-radius:${radius}px;opacity:0;will-change:transform,opacity;pointer-events:none`;
      layer.appendChild(im);
      return im;
    });
    let slot = 0, pic = 0, z = 1;
    let lastX = NaN, lastY = NaN;

    const spawn = (x: number, y: number, dx: number, dy: number) => {
      const im = pool[slot];
      slot = (slot + 1) % POOL;
      im.getAnimations().forEach((a) => a.cancel());
      im.src = images[pic];
      pic = (pic + 1) % images.length;
      im.style.zIndex = String(z++);
      const w = size, h = im.offsetHeight || size * 1.25;
      const rot = (Math.random() * 2 - 1) * rotate;
      const at = `translate(${(x - w / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px) rotate(${rot.toFixed(1)}deg)`;
      // Pictures arrive with a little of the cursor's motion, then leave.
      const from = `translate(${(x - w / 2 - dx * 0.4).toFixed(1)}px, ${(y - h / 2 - dy * 0.4).toFixed(1)}px) rotate(${rot.toFixed(1)}deg) scale(.6)`;
      const out =
        variant === "drop"
          ? `translate(${(x - w / 2).toFixed(1)}px, ${(y - h / 2 + 160).toFixed(1)}px) rotate(${(rot * 2).toFixed(1)}deg) scale(.9)`
          : variant === "depth"
            ? `${at} scale(.35)`
            : `${at} scale(.85)`;
      im.animate(
        [
          { transform: from, opacity: 0, offset: 0 },
          { transform: `${at} scale(1)`, opacity: 1, offset: 0.18 },
          { transform: `${at} scale(1)`, opacity: 1, offset: 0.55 },
          { transform: out, opacity: 0, offset: 1 },
        ],
        { duration: life, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" },
      );
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = root.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      if (Number.isNaN(lastX)) {
        lastX = x;
        lastY = y;
        return;
      }
      const dx = x - lastX, dy = y - lastY;
      if (Math.hypot(dx, dy) >= spacing) {
        spawn(x, y, dx, dy);
        lastX = x;
        lastY = y;
      }
    };
    const onLeave = () => {
      lastX = NaN;
      lastY = NaN;
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);

    // Touch screens: a slow figure-eight while the area is on screen.
    let raf = 0, visible = false, t0 = 0, ax = NaN, ay = NaN;
    const auto = autoplayOnTouch && !window.matchMedia("(any-pointer: fine)").matches;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      const W = root.clientWidth, H = root.clientHeight;
      const x = W / 2 + Math.sin(t * 0.9) * W * 0.32;
      const y = H / 2 + Math.sin(t * 1.8) * H * 0.22;
      if (Number.isNaN(ax) || Math.hypot(x - ax, y - ay) >= spacing) {
        spawn(x, y, Number.isNaN(ax) ? 0 : x - ax, Number.isNaN(ay) ? 0 : y - ay);
        ax = x;
        ay = y;
      }
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && auto) raf = requestAnimationFrame(loop);
    });
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      pool.forEach((im) => im.remove());
    };
  }, [key, size, aspect, spacing, life, variant, rotate, radius, autoplayOnTouch]);

  return (
    <div ref={rootRef} className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <div ref={layerRef} aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0 }} />
      {children ? <div style={{ position: "relative", zIndex: 1 }}>{children}</div> : null}
    </div>
  );
}
