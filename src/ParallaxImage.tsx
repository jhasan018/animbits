"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type ParallaxImageProps = {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  /** How far the picture drifts inside its frame, as a share of the frame's height (0–0.4). Negative drifts the other way. */
  speed?: number;
  /** Also zoom out slightly as the frame crosses the screen. */
  zoom?: boolean;
  /** Corner radius, in px. */
  radius?: number;
  /** Passed to the <img>. */
  sizes?: string;
  srcSet?: string;
  loading?: "lazy" | "eager";
};

/**
 * A picture that moves a little slower than its frame as you scroll, for a sense of depth.
 * Size the frame with `style` or `className` (e.g. an aspect ratio); the picture covers it.
 */
export default function ParallaxImage({
  src,
  alt,
  className = "",
  style,
  speed = 0.15,
  zoom = false,
  radius = 0,
  sizes,
  srcSet,
  loading = "lazy",
}: ParallaxImageProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const k = Math.max(-0.4, Math.min(0.4, speed));

  useEffect(() => {
    const frame = frameRef.current;
    const img = imgRef.current;
    if (!frame || !img) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let visible = false;
    const paint = () => {
      raf = 0;
      const r = frame.getBoundingClientRect();
      const vh = window.innerHeight;
      // -1 when the frame enters at the bottom, +1 when it leaves at the top.
      const p = Math.max(-1, Math.min(1, (vh / 2 - (r.top + r.height / 2)) / (vh / 2 + r.height / 2)));
      const y = p * k * r.height;
      const s = zoom ? 1.12 - 0.12 * (p + 1) / 2 : 1;
      img.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`;
    };
    const onScroll = () => {
      if (visible && !raf) raf = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) onScroll();
    });
    io.observe(frame);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    paint();
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [k, zoom]);

  // The picture is taller than the frame by the drift distance at both ends, so no edge ever shows.
  const extra = Math.abs(k) * 100;
  return (
    <div ref={frameRef} className={className} style={{ position: "relative", overflow: "hidden", borderRadius: radius, ...style }}>
      <img
        ref={imgRef}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        alt={alt}
        loading={loading}
        decoding="async"
        style={{
          position: "absolute",
          left: 0,
          top: `-${extra}%`,
          width: "100%",
          height: `${100 + extra * 2}%`,
          objectFit: "cover",
          willChange: "transform",
        }}
      />
    </div>
  );
}
