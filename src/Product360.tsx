"use client";

import { useEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";

type Product360Props = {
  /** URL of frame i (0-based). Frames should go once around, evenly spaced, without repeating the first. */
  src: (i: number) => string;
  count: number;
  /** Description of the product for screen readers. */
  alt: string;
  /** Frame to start on. */
  start?: number;
  /** Pixels of dragging per frame. Lower spins faster. */
  sensitivity?: number;
  /** Flip which way dragging turns the frames (for sequences shot the other way round). */
  reverse?: boolean;
  /** Keep spinning briefly after a flick. */
  inertia?: boolean;
  /** Turn once, slowly, when it first comes into view, to show it can spin. */
  hint?: boolean;
  /** Text of the small hint label. Pass "" to hide it. */
  hintLabel?: string;
  className?: string;
  style?: CSSProperties;
  onFrame?: (i: number) => void;
};

const CSS = `
.ab-360{position:relative;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none;outline:none}
.ab-360[data-drag]{cursor:grabbing}
.ab-360:focus-visible{box-shadow:0 0 0 3px #fff,0 0 0 6px #111}
.ab-360 canvas{display:block;width:100%;height:100%}
.ab-360 .ab-360-hint{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:6px 12px;border-radius:99px;background:rgba(0,0,0,.65);color:#fff;font-size:13px;font-weight:600;pointer-events:none;transition:opacity .4s;white-space:nowrap}
.ab-360[data-used] .ab-360-hint{opacity:0}
.ab-360 .ab-360-load{position:absolute;inset:0;display:grid;place-items:center;font-size:13px;opacity:.6;pointer-events:none}
`;

/**
 * Drag to spin a product through a sequence of photos or renders taken all the way around it.
 * Works with a mouse, a finger, and the arrow keys.
 */
export default function Product360({
  src,
  count,
  alt,
  start = 0,
  sensitivity = 12,
  reverse = false,
  inertia = true,
  hint = true,
  hintLabel = "Drag to spin",
  className = "",
  style,
  onFrame,
}: Product360Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const loadRef = useRef<HTMLDivElement>(null);
  const srcRef = useRef(src);
  srcRef.current = src;
  const onFrameRef = useRef(onFrame);
  onFrameRef.current = onFrame;
  const api = useRef<{ step: (d: number) => void; go: (i: number) => void } | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!root || !canvas || !ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const images: (HTMLImageElement | null)[] = new Array(count).fill(null);
    let loaded = 0;
    let pos = ((start % count) + count) % count; // fractional frame
    let vel = 0; // frames per second
    let raf = 0;
    let last = 0;
    let disposed = false;
    let drawn = -1;

    const wrap = (i: number) => ((Math.round(i) % count) + count) % count;
    const nearest = (i: number) => {
      for (let d = 0; d < count; d++) {
        if (images[wrap(i + d)]) return wrap(i + d);
        if (images[wrap(i - d)]) return wrap(i - d);
      }
      return -1;
    };
    const resize = () => {
      const r = root.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      drawn = -1;
      draw();
    };
    const draw = () => {
      const i = nearest(pos);
      if (i < 0 || i === drawn) return;
      const img = images[i]!;
      const s = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      drawn = i;
      root.setAttribute("aria-valuenow", String(Math.round((wrap(pos) / count) * 360)));
      root.setAttribute("aria-valuetext", `Turned ${Math.round((wrap(pos) / count) * 360)} degrees`);
      onFrameRef.current?.(wrap(pos));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragging) {
        pos += vel * dt;
        vel *= Math.pow(0.04, dt); // friction
        if (Math.abs(vel) < 0.3) vel = 0;
      }
      draw();
      raf = vel !== 0 || dragging || hinting ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };

    // Load: first frame, then the rest, nearest first.
    const order = [0, ...Array.from({ length: count - 1 }, (_, k) => (k % 2 ? count - Math.ceil((k + 1) / 2) : Math.ceil((k + 1) / 2)))].map((k) => wrap(pos + k));
    order.forEach((i) => {
      const img = new Image();
      img.decoding = "async";
      img.src = srcRef.current(i);
      img
        .decode()
        .catch(() => {})
        .then(() => {
          if (disposed || !img.naturalWidth) return;
          images[i] = img;
          loaded++;
          if (loadRef.current) loadRef.current.textContent = loaded < count ? `${Math.round((loaded / count) * 100)}%` : "";
          drawn = -1;
          draw();
        });
    });

    // Dragging
    let dragging = false;
    let startX = 0;
    let startPos = 0;
    let lastX = 0;
    let lastT = 0;
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      hinting = false;
      root.setAttribute("data-drag", "");
      root.setAttribute("data-used", "");
      root.setPointerCapture(e.pointerId);
      startX = lastX = e.clientX;
      startPos = pos;
      lastT = performance.now();
      vel = 0;
      kick();
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      // Dragging right moves forward through the frames (or backward with reverse).
      const dir = reverse ? -1 : 1;
      pos = startPos + (dir * (e.clientX - startX)) / sensitivity;
      const now = performance.now();
      const dt = (now - lastT) / 1000;
      if (dt > 0) vel = vel * 0.6 + ((dir * (e.clientX - lastX)) / sensitivity / dt) * 0.4;
      lastX = e.clientX;
      lastT = now;
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      root.removeAttribute("data-drag");
      if (!inertia || reduced || performance.now() - lastT > 80) vel = 0;
      kick();
    };
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);

    // One slow turn when first seen, to show it spins.
    let hinting = false;
    let io: IntersectionObserver | null = null;
    if (hint && !reduced) {
      io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting || root.hasAttribute("data-used")) return;
          io?.disconnect();
          const begin = performance.now();
          const from = pos;
          hinting = true;
          const spin = (now: number) => {
            if (disposed || !hinting) return;
            const t = Math.min(1, (now - begin) / 2600);
            const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            pos = from + ease * count * 0.5; // half a turn
            draw();
            if (t < 1) requestAnimationFrame(spin);
            else hinting = false;
          };
          requestAnimationFrame(spin);
        },
        { threshold: 0.6 }
      );
      io.observe(root);
    }

    api.current = {
      step: (d) => {
        hinting = false;
        root.setAttribute("data-used", "");
        pos = Math.round(pos) + d;
        vel = 0;
        draw();
      },
      go: (i) => {
        pos = i;
        vel = 0;
        draw();
      },
    };

    const ro = new ResizeObserver(resize);
    ro.observe(root);
    return () => {
      disposed = true;
      hinting = false;
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro.disconnect();
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
    };
  }, [count, start, sensitivity, reverse, inertia, hint]);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const a = api.current;
    if (!a) return;
    const big = Math.max(1, Math.round(count / 8));
    if (e.key === "ArrowRight" || e.key === "ArrowUp") a.step(e.shiftKey ? big : 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") a.step(e.shiftKey ? -big : -1);
    else if (e.key === "Home") a.go(0);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={rootRef}
      className={`ab-360 ${className}`}
      style={style}
      tabIndex={0}
      role="slider"
      aria-roledescription="360 degree viewer"
      aria-label={alt}
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={0}
      onKeyDown={onKey}
    >
      <style href="animbits-product-360" precedence="animbits">
        {CSS}
      </style>
      <canvas ref={canvasRef} aria-hidden="true" />
      <div ref={loadRef} className="ab-360-load" aria-hidden="true" />
      {hintLabel ? (
        <span className="ab-360-hint" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 12a8 4 0 0 0 16 0M4 12a8 4 0 0 1 16 0" opacity=".5" />
            <path d="M17 9l3 3-3 3M7 9l-3 3 3 3" />
          </svg>
          {hintLabel}
        </span>
      ) : null}
    </div>
  );
}
