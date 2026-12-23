"use client";

import { useEffect, useRef, type CSSProperties, type ImgHTMLAttributes } from "react";

type PixelRevealProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & {
  src: string;
  alt: string;
  /** "pixel": big blocks that get finer. "dither": blocks with ordered dithering and few colors, like an old screen. */
  mode?: "pixel" | "dither";
  /** Length of the whole reveal, in ms. */
  duration?: number;
  /** Number of steps from coarse to sharp. */
  steps?: number;
  /** Size of the first blocks, in CSS px. */
  startSize?: number;
  /** How much of the image must be on screen before it starts (0–1). */
  threshold?: number;
  /** Class for the wrapper around the image. */
  wrapperClassName?: string;
  wrapperStyle?: CSSProperties;
  onRevealed?: () => void;
};

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

const CSS = `
@media (prefers-reduced-motion:no-preference){[data-ab-px]:not([data-done])>img{opacity:0}}
[data-ab-px]>canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
`;

/**
 * An image that resolves from big pixel blocks (or dithering) when it scrolls into view.
 * It is a real <img>: pass width, height, sizes, srcSet, className and so on as usual.
 */
export default function PixelReveal({
  src,
  alt,
  mode = "pixel",
  duration = 1200,
  steps = 8,
  startSize = 48,
  threshold = 0.25,
  wrapperClassName = "",
  wrapperStyle,
  onRevealed,
  ...imgProps
}: PixelRevealProps) {
  const wrapRef = useRef<HTMLSpanElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const doneRef = useRef(onRevealed);
  doneRef.current = onRevealed;

  useEffect(() => {
    const wrap = wrapRef.current;
    const img = imgRef.current;
    if (!wrap || !img) return;
    wrap.removeAttribute("data-done");
    const finish = () => {
      wrap.setAttribute("data-done", "");
      wrap.querySelector("canvas")?.remove();
      doneRef.current?.();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    wrap.appendChild(canvas);
    const ctx = canvas.getContext("2d");
    const small = document.createElement("canvas");
    const sctx = small.getContext("2d", { willReadFrequently: true });
    if (!ctx || !sctx) {
      finish();
      return;
    }
    let disposed = false;
    let timer = 0;
    let useDither = mode === "dither";

    const sizeCanvas = () => {
      const r = img.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      return { w: r.width, h: r.height };
    };

    // Where the image sits in its box, following the img's object-fit.
    const sourceRect = (bw: number, bh: number) => {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      const fit = getComputedStyle(img).objectFit;
      if (fit === "cover") {
        const s = Math.max(bw / iw, bh / ih);
        const sw = bw / s;
        const sh = bh / s;
        return { sx: (iw - sw) / 2, sy: (ih - sh) / 2, sw, sh };
      }
      return { sx: 0, sy: 0, sw: iw, sh: ih };
    };

    const drawStep = (block: number, levels: number) => {
      const { w, h } = sizeCanvas();
      const cols = Math.max(1, Math.round(w / block));
      const rows = Math.max(1, Math.round(h / block));
      small.width = cols;
      small.height = rows;
      sctx.imageSmoothingEnabled = true;
      sctx.imageSmoothingQuality = "medium";
      const s = sourceRect(w, h);
      sctx.drawImage(img, s.sx, s.sy, s.sw, s.sh, 0, 0, cols, rows);
      if (useDither) {
        try {
          const data = sctx.getImageData(0, 0, cols, rows);
          const d = data.data;
          const q = 255 / (levels - 1);
          for (let y = 0; y < rows; y++)
            for (let x = 0; x < cols; x++) {
              const t = BAYER[(y & 3) * 4 + (x & 3)] * q;
              const i = (y * cols + x) * 4;
              for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, Math.round((d[i + c] + t) / q) * q));
            }
          sctx.putImageData(data, 0, 0);
        } catch {
          // Image from another origin without CORS: pixel mode still works.
          useDither = false;
        }
      }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    };

    const run = () => {
      const n = Math.max(2, steps);
      // Dithering needs more, smaller dots to read as an image.
      const first = useDither ? Math.max(3, startSize / 6) : startSize;
      let k = 0;
      const next = () => {
        if (disposed) return;
        if (k >= n) return finish();
        const f = k / (n - 1);
        const block = Math.max(1, first * Math.pow(1 / first, f));
        const levels = Math.round(3 + f * 13);
        if (block <= 1.01 && k === n - 1) return finish();
        drawStep(block, levels);
        k++;
        timer = window.setTimeout(next, duration / n);
      };
      next();
    };

    let io: IntersectionObserver | null = null;
    const ready = () => {
      if (disposed) return;
      drawStep(useDither ? Math.max(3, startSize / 6) : startSize, 3);
      io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            io?.disconnect();
            run();
          }
        },
        { threshold }
      );
      io.observe(wrap);
    };
    if (img.complete && img.naturalWidth) ready();
    else {
      img.addEventListener("load", ready, { once: true });
      img.addEventListener("error", finish, { once: true });
    }
    return () => {
      disposed = true;
      clearTimeout(timer);
      io?.disconnect();
      img.removeEventListener("load", ready);
      img.removeEventListener("error", finish);
      canvas.remove();
    };
  }, [src, mode, duration, steps, startSize, threshold]);

  return (
    <span ref={wrapRef} data-ab-px="" className={wrapperClassName} style={{ position: "relative", display: "block", ...wrapperStyle }}>
      <style href="animbits-pixel-reveal" precedence="animbits">
        {CSS}
      </style>
      <noscript>
        <style>{"[data-ab-px]>img{opacity:1!important}"}</style>
      </noscript>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imgRef} src={src} alt={alt} {...imgProps} />
    </span>
  );
}
