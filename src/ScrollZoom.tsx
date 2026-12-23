"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type ScrollZoomProps = {
  /** Picture or video (.mp4/.webm plays muted on a loop). */
  src: string;
  alt: string;
  /** Poster for a video. */
  poster?: string;
  /** Start size of the frame, as a share of the screen: [width, height], 0–1. */
  from?: [number, number];
  /** Corner radius at the start, in px. It shrinks to 0 as the frame fills the screen. */
  radius?: number;
  /** How long the zoom lasts, in screen heights of scrolling. */
  length?: number;
  /** Two words that sit beside the frame and slide apart as it grows. */
  words?: [string, string];
  /** Class for the two words (font, size, color). */
  wordsClassName?: string;
  /** Content that fades in over the full-screen picture at the end (a heading, a button). */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Background around the frame. */
  background?: string;
};

const isVideo = (s: string) => /\.(mp4|webm|mov)(\?|#|$)/i.test(s);

/**
 * A picture or video that starts small in a frame and grows to fill the screen as you scroll,
 * with optional words that part around it and content that appears at the end.
 */
export default function ScrollZoom({
  src,
  alt,
  poster,
  from = [0.36, 0.42],
  radius = 18,
  length = 1.6,
  words,
  wordsClassName = "",
  children,
  className = "",
  style,
  background = "transparent",
}: ScrollZoomProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const leftRef = useRef<HTMLSpanElement>(null);
  const rightRef = useRef<HTMLSpanElement>(null);
  const overRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const media = mediaRef.current;
    if (!section || !media) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const inner = media.firstElementChild as HTMLElement | null;
    // Videos play only while on screen, and not at all with reduced motion.
    const video = inner instanceof HTMLVideoElement ? inner : null;
    let io: IntersectionObserver | null = null;
    if (video) {
      if (reduced) video.pause();
      else {
        io = new IntersectionObserver(([e]) => (e.isIntersecting ? video.play().catch(() => {}) : video.pause()));
        io.observe(section);
      }
    }
    let raf = 0;
    let p = -1;

    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const paint = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      const travel = r.height - window.innerHeight;
      const raw = travel > 0 ? Math.min(1, Math.max(0, -r.top / travel)) : 1;
      // The zoom takes the first 80% of the scroll; the last 20% holds the full-screen picture.
      const t = reduced ? 1 : ease(Math.min(1, raw / 0.8));
      if (t === p) return;
      p = t;
      const W = window.innerWidth, H = window.innerHeight;
      const w = W * (from[0] + (1 - from[0]) * t);
      const h = H * (from[1] + (1 - from[1]) * t);
      const ix = (W - w) / 2, iy = (H - h) / 2;
      const rad = radius * (1 - t);
      media.style.clipPath = `inset(${iy.toFixed(1)}px ${ix.toFixed(1)}px round ${rad.toFixed(1)}px)`;
      if (inner) inner.style.transform = `scale(${(1.25 - 0.25 * t).toFixed(4)})`;
      // Words start just outside the frame and part with it.
      const gapX = w / 2 + 24;
      if (leftRef.current) leftRef.current.style.transform = `translate(calc(-100% - ${gapX.toFixed(1)}px), -50%)`;
      if (rightRef.current) rightRef.current.style.transform = `translate(${gapX.toFixed(1)}px, -50%)`;
      const fadeWords = Math.max(0, 1 - t * 1.6);
      if (leftRef.current) leftRef.current.style.opacity = fadeWords.toFixed(3);
      if (rightRef.current) rightRef.current.style.opacity = fadeWords.toFixed(3);
      if (overRef.current) {
        const o = Math.max(0, Math.min(1, (raw - 0.7) / 0.2));
        overRef.current.style.opacity = (reduced ? 1 : o).toFixed(3);
        overRef.current.style.transform = `translateY(${((1 - o) * 30).toFixed(1)}px)`;
        overRef.current.style.pointerEvents = o > 0.5 ? "auto" : "none";
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const onResize = () => {
      p = -1;
      onScroll();
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [from[0], from[1], radius]);

  const mediaStyle: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", willChange: "transform" };

  return (
    <section
      ref={sectionRef}
      className={className}
      style={{ position: "relative", height: `${(1 + length) * 100}vh`, background, ...style }}
    >
      <div ref={stageRef} style={{ position: "sticky", top: 0, height: "100vh", overflow: "clip" }}>
        <div ref={mediaRef} style={{ position: "absolute", inset: 0, overflow: "hidden", willChange: "clip-path" }}>
          {isVideo(src) ? (
            <video src={src} poster={poster} muted loop playsInline autoPlay aria-label={alt} style={mediaStyle} />
          ) : (
            <img src={src} alt={alt} style={mediaStyle} />
          )}
        </div>
        {words ? (
          <div aria-hidden="true" className={wordsClassName} style={{ position: "absolute", left: "50%", top: "50%", whiteSpace: "nowrap", pointerEvents: "none" }}>
            <span ref={leftRef} style={{ position: "absolute", left: 0, top: 0 }}>{words[0]}</span>
            <span ref={rightRef} style={{ position: "absolute", left: 0, top: 0 }}>{words[1]}</span>
          </div>
        ) : null}
        {words ? <h2 style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{`${words[0]} ${words[1]}`}</h2> : null}
        {children ? (
          <div ref={overRef} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", opacity: 0 }}>
            {children}
          </div>
        ) : null}
      </div>
    </section>
  );
}
