"use client";

import { useEffect, useId, useRef, type CSSProperties, type ImgHTMLAttributes } from "react";

type MaskRevealProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "alt"> & {
  src: string;
  alt: string;
  /** "lines": strips that grow across. "shapes": dots that grow until they join. "brush": a painted stroke. */
  variant?: "lines" | "shapes" | "brush";
  /** Which way the wipe travels. */
  direction?: "right" | "left" | "down" | "up";
  /** Number of strips (lines) or columns of dots (shapes). */
  count?: number;
  /** Length of the reveal, in ms. */
  duration?: number;
  /** How much of the image must be on screen before it starts (0–1). */
  threshold?: number;
  wrapperClassName?: string;
  wrapperStyle?: CSSProperties;
  onRevealed?: () => void;
};

const NS = "http://www.w3.org/2000/svg";
const CSS = `
@media (prefers-reduced-motion:no-preference){[data-ab-mask]:not([data-done])>img{opacity:0}}
[data-ab-mask]>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
`;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * An image that wipes in through strips, growing dots or a brush stroke when it scrolls into view.
 * It is a real <img>: pass width, height, sizes, className and so on as usual.
 */
export default function MaskReveal({
  src,
  alt,
  variant = "lines",
  direction = "right",
  count,
  duration = 1100,
  threshold = 0.3,
  wrapperClassName = "",
  wrapperStyle,
  onRevealed,
  ...imgProps
}: MaskRevealProps) {
  const uid = "ab-mask-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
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
      wrap.querySelector("svg")?.remove();
      doneRef.current?.();
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    const r = img.getBoundingClientRect();
    const W = Math.max(1, r.width);
    const H = Math.max(1, r.height);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("preserveAspectRatio", "none");
    const defs = document.createElementNS(NS, "defs");
    const mask = document.createElementNS(NS, "mask");
    mask.setAttribute("id", uid);
    mask.setAttribute("maskUnits", "userSpaceOnUse");
    mask.setAttribute("x", "0");
    mask.setAttribute("y", "0");
    mask.setAttribute("width", String(W));
    mask.setAttribute("height", String(H));
    const bg = document.createElementNS(NS, "rect");
    bg.setAttribute("width", String(W));
    bg.setAttribute("height", String(H));
    bg.setAttribute("fill", "black");
    mask.appendChild(bg);
    defs.appendChild(mask);
    svg.appendChild(defs);
    const image = document.createElementNS(NS, "image");
    image.setAttribute("href", img.currentSrc || src);
    image.setAttribute("width", String(W));
    image.setAttribute("height", String(H));
    const fit = getComputedStyle(img).objectFit;
    image.setAttribute("preserveAspectRatio", fit === "cover" ? "xMidYMid slice" : fit === "fill" ? "none" : "xMidYMid meet");
    image.setAttribute("mask", `url(#${uid})`);
    svg.appendChild(image);
    wrap.appendChild(svg);

    // Build the shapes; each gets an update(t) for its own local progress.
    const parts: { delay: number; span: number; update: (t: number) => void }[] = [];
    const horizontal = direction === "right" || direction === "left";
    if (variant === "lines") {
      const n = count ?? 7;
      for (let i = 0; i < n; i++) {
        const rect = document.createElementNS(NS, "rect");
        rect.setAttribute("fill", "white");
        mask.appendChild(rect);
        const a = horizontal ? H / n : W / n;
        const pos = i * a;
        parts.push({
          delay: (i / n) * 0.45,
          span: 0.55,
          update: (t) => {
            const e = easeInOut(t);
            if (horizontal) {
              const w = W * e;
              rect.setAttribute("x", String(direction === "right" ? 0 : W - w));
              rect.setAttribute("y", String(pos - 0.5));
              rect.setAttribute("width", String(w));
              rect.setAttribute("height", String(a + 1));
            } else {
              const h = H * e;
              rect.setAttribute("x", String(pos - 0.5));
              rect.setAttribute("y", String(direction === "down" ? 0 : H - h));
              rect.setAttribute("width", String(a + 1));
              rect.setAttribute("height", String(h));
            }
          },
        });
      }
    } else if (variant === "shapes") {
      const cols = count ?? 10;
      const cell = W / cols;
      const rows = Math.ceil(H / cell);
      const ox = direction === "left" ? W : direction === "right" ? 0 : W / 2;
      const oy = direction === "up" ? H : direction === "down" ? 0 : H / 2;
      const maxD = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy));
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const cx = (x + 0.5) * cell;
          const cy = (y + 0.5) * cell;
          const c = document.createElementNS(NS, "circle");
          c.setAttribute("cx", String(cx));
          c.setAttribute("cy", String(cy));
          c.setAttribute("fill", "white");
          mask.appendChild(c);
          const R = cell * 0.75;
          parts.push({ delay: (Math.hypot(cx - ox, cy - oy) / maxD) * 0.55, span: 0.45, update: (t) => c.setAttribute("r", String(R * easeOut(t))) });
        }
    } else {
      // Brush: one stroke zigzagging across in three passes, with rough edges from a displacement filter.
      const filter = document.createElementNS(NS, "filter");
      filter.setAttribute("id", `${uid}-rough`);
      filter.setAttribute("x", "-20%");
      filter.setAttribute("y", "-20%");
      filter.setAttribute("width", "140%");
      filter.setAttribute("height", "140%");
      filter.innerHTML = `<feTurbulence type="fractalNoise" baseFrequency="${(0.9 / Math.min(W, H)) * 30}" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="${Math.min(W, H) * 0.12}" xChannelSelector="R" yChannelSelector="G"/>`;
      defs.appendChild(filter);
      const path = document.createElementNS(NS, "path");
      const rowsN = 3;
      const sw = (horizontal ? H : W) / 2.3;
      let d = "";
      for (let i = 0; i < rowsN; i++) {
        const along = ((i + 0.5) / rowsN) * (horizontal ? H : W);
        const fromStart = i % 2 === 0;
        const a0 = fromStart ? -0.1 : 1.1;
        const a1 = fromStart ? 1.1 : -0.1;
        const L = horizontal ? W : H;
        const p0 = horizontal ? [a0 * L, along] : [along, a0 * L];
        const p1 = horizontal ? [a1 * L, along + (horizontal ? H : W) * 0.04] : [along + W * 0.04, a1 * L];
        d += `${i === 0 ? "M" : "L"} ${p0[0]} ${p0[1]} L ${p1[0]} ${p1[1]} `;
      }
      path.setAttribute("d", d);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "white");
      path.setAttribute("stroke-width", String(sw));
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      path.setAttribute("filter", `url(#${uid}-rough)`);
      if (direction === "left" || direction === "up") path.setAttribute("transform", horizontal ? `matrix(-1 0 0 1 ${W} 0)` : `matrix(1 0 0 -1 0 ${H})`);
      mask.appendChild(path);
      const len = path.getTotalLength();
      path.setAttribute("stroke-dasharray", String(len));
      parts.push({ delay: 0, span: 1, update: (t) => path.setAttribute("stroke-dashoffset", String(len * (1 - easeInOut(t)))) });
    }
    parts.forEach((p) => p.update(0));

    let raf = 0;
    let disposed = false;
    const play = () => {
      const t0 = performance.now();
      const frame = (now: number) => {
        if (disposed) return;
        const g = Math.min(1, (now - t0) / duration);
        parts.forEach((p) => p.update(Math.min(1, Math.max(0, (g - p.delay) / p.span))));
        if (g < 1) raf = requestAnimationFrame(frame);
        else finish();
      };
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          io.disconnect();
          play();
        }
      },
      { threshold }
    );
    const start = () => !disposed && io.observe(wrap);
    if (img.complete && img.naturalWidth) start();
    else {
      img.addEventListener("load", start, { once: true });
      img.addEventListener("error", finish, { once: true });
    }
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      img.removeEventListener("load", start);
      img.removeEventListener("error", finish);
      svg.remove();
    };
  }, [uid, src, variant, direction, count, duration, threshold]);

  return (
    <span ref={wrapRef} data-ab-mask="" className={wrapperClassName} style={{ position: "relative", display: "block", ...wrapperStyle }}>
      <style href="animbits-mask-reveal" precedence="animbits">
        {CSS}
      </style>
      <noscript>
        <style>{"[data-ab-mask]>img{opacity:1!important}"}</style>
      </noscript>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={imgRef} src={src} alt={alt} {...imgProps} />
    </span>
  );
}
