"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePerformanceTier, type PerformanceTier } from "./lib/performance";

type FrameSet = {
  /** URL of frame i (0-based), e.g. (i) => `/seq/${String(i + 1).padStart(3, "0")}.webp` */
  src: (i: number) => string;
  /** Number of frames. */
  count: number;
};

type FrameScrubProps = FrameSet & {
  /** Smaller frames for narrow screens (below `breakpoint`), e.g. 720px wide instead of 1920px. */
  mobile?: FrameSet;
  /** Width (px) below which `mobile` frames are used. */
  breakpoint?: number;
  /** How much scrolling plays the whole sequence. Any CSS height; the sequence stays pinned meanwhile. */
  scrollLength?: string;
  /** "cover" fills the screen and crops; "contain" shows the whole frame. */
  fit?: "cover" | "contain";
  /** Background behind the frames (seen with fit="contain" and before the first frame loads). */
  background?: string;
  /** 0–1: how closely the sequence follows the scroll (1 = exactly; lower is smoother). */
  smoothing?: number;
  /** On slow devices, load only every Nth frame. */
  lowTierStep?: number;
  /** Force the full or light version instead of detecting the device. */
  tier?: PerformanceTier;
  /** Description of the sequence for screen readers. */
  alt?: string;
  /** Content shown over the frames. The pinned element has a `--frame-progress` CSS variable (0–1). */
  children?: ReactNode;
  className?: string;
  onProgress?: (progress: number) => void;
};

/**
 * Plays an image sequence frame by frame as the page scrolls (the "product page" effect).
 * Frames load coarse to fine, so any scroll position shows a nearby frame within moments.
 */
export default function FrameScrub({
  src,
  count,
  mobile,
  breakpoint = 768,
  scrollLength = "300vh",
  fit = "cover",
  background = "#000",
  smoothing = 0.25,
  lowTierStep = 2,
  tier: forcedTier,
  alt = "",
  children,
  className = "",
  onProgress,
}: FrameScrubProps) {
  const tier = usePerformanceTier(forcedTier);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const srcRef = useRef(src);
  srcRef.current = src;
  const mobileSrcRef = useRef(mobile?.src);
  mobileSrcRef.current = mobile?.src;
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;
  const mobileCount = mobile?.count ?? 0;

  useEffect(() => {
    const wrap = wrapRef.current;
    const pin = pinRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !pin || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const useMobile = !!mobileCount && !!mobileSrcRef.current && window.innerWidth < breakpoint;
    const total = useMobile ? mobileCount : count;
    const url = useMobile ? mobileSrcRef.current! : srcRef.current;
    const step = tier === "low" ? Math.max(1, Math.floor(lowTierStep)) : 1;
    // Frames we will actually use; the last frame is always included.
    const used: number[] = [];
    for (let i = 0; i < total; i += step) used.push(i);
    if (used[used.length - 1] !== total - 1) used.push(total - 1);

    const images: (HTMLImageElement | null)[] = new Array(used.length).fill(null);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const follow = reduced ? 1 : Math.max(0.02, Math.min(1, smoothing));
    let disposed = false;
    let target = 0; // position in `used`, fractional
    let shown = 0;
    let drawnIndex = -1;
    let raf = 0;
    let inView = false;

    // ---- loading: first frame, then coarse to fine (every 32nd, 16th, … 1st)
    const order: number[] = [];
    const seen = new Set<number>();
    const add = (i: number) => {
      if (i >= 0 && i < used.length && !seen.has(i)) seen.add(i), order.push(i);
    };
    add(0);
    for (let gapN = 32; gapN >= 1; gapN = gapN / 2) for (let i = 0; i < used.length; i += gapN) add(i);
    add(used.length - 1);
    let next = 0;
    let loading = 0;
    const MAX_PARALLEL = 6;
    const pump = () => {
      while (!disposed && loading < MAX_PARALLEL && next < order.length) {
        const i = order[next++];
        loading++;
        const img = new Image();
        img.decoding = "async";
        img.src = url(used[i]);
        const done = (ok: boolean) => {
          loading--;
          if (disposed) return;
          if (ok) {
            images[i] = img;
            // Redraw if this frame is closer to where we are than what is on screen.
            if (drawnIndex < 0 || Math.abs(i - Math.round(shown)) < Math.abs(drawnIndex - Math.round(shown))) draw(true);
          }
          pump();
        };
        img
          .decode()
          .then(() => done(true))
          .catch(() => done(img.complete && img.naturalWidth > 0));
      }
    };

    // ---- drawing
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = pin.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      drawnIndex = -1;
      draw(true);
    };
    const nearestLoaded = (i: number) => {
      if (images[i]) return i;
      for (let d = 1; d < used.length; d++) {
        if (images[i - d]) return i - d;
        if (images[i + d]) return i + d;
      }
      return -1;
    };
    const draw = (force = false) => {
      const want = Math.round(shown);
      const i = nearestLoaded(want);
      if (i < 0 || (i === drawnIndex && !force)) return;
      const img = images[i]!;
      const cw = canvas.width;
      const ch = canvas.height;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      if (!iw || !ih) return;
      const s = fit === "cover" ? Math.max(cw / iw, ch / ih) : Math.min(cw / iw, ch / ih);
      const w = iw * s;
      const h = ih * s;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, cw, ch);
      ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
      drawnIndex = i;
    };

    // ---- scroll
    const readScroll = () => {
      const r = wrap.getBoundingClientRect();
      const range = r.height - window.innerHeight;
      const p = range > 0 ? Math.min(1, Math.max(0, -r.top / range)) : 0;
      target = p * (used.length - 1);
      pin.style.setProperty("--frame-progress", p.toFixed(4));
      onProgressRef.current?.(p);
    };
    const tick = () => {
      shown += (target - shown) * follow;
      if (Math.abs(target - shown) < 0.01) shown = target;
      draw();
      raf = shown !== target && inView ? requestAnimationFrame(tick) : 0;
    };
    const onScroll = () => {
      readScroll();
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([e]) => {
        inView = e.isIntersecting;
        if (inView) {
          window.addEventListener("scroll", onScroll, { passive: true });
          onScroll();
        } else window.removeEventListener("scroll", onScroll);
      },
      { rootMargin: "20% 0px" }
    );
    const ro = new ResizeObserver(resize);
    ro.observe(pin);
    io.observe(wrap);
    readScroll();
    shown = target;
    resize();
    // Wait a moment: the device check may still switch to the light frame set right after mount.
    const startTimer = window.setTimeout(pump, 40);

    return () => {
      disposed = true;
      clearTimeout(startTimer);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      images.forEach((img) => img && (img.src = ""));
    };
  }, [count, mobileCount, breakpoint, fit, background, smoothing, lowTierStep, tier]);

  return (
    <div ref={wrapRef} className={className} style={{ position: "relative", height: scrollLength }}>
      <div ref={pinRef} style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", background }}>
        <canvas
          ref={canvasRef}
          role={alt ? "img" : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
        />
        {children ? <div style={{ position: "relative", height: "100%" }}>{children}</div> : null}
      </div>
    </div>
  );
}
