"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

type HoverPreviewProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Width of the floating preview, in px. Height follows `aspect`. */
  width?: number;
  /** Aspect ratio of the preview, e.g. "4 / 3" or "16 / 9". */
  aspect?: string;
  /** Corner radius of the preview, in px. */
  radius?: number;
  /** Where the preview sits relative to the cursor, in px. */
  offset?: [number, number];
  /** 0–1, how closely the preview follows the cursor (1 = no lag). */
  smoothing?: number;
  /** Max tilt in degrees while the cursor moves fast. 0 turns tilting off. */
  tilt?: number;
  /** How a new picture replaces the old one when you move to another link. */
  swap?: "wipe" | "fade";
  /** Show the preview beside a link that gets keyboard focus. */
  showOnFocus?: boolean;
  zIndex?: number;
};

const isVideo = (src: string) => /\.(mp4|webm|mov)(\?|#|$)/i.test(src);

/**
 * Text links that show a floating picture or video while the cursor is over them.
 * Mark any element inside with the picture to show:
 *
 *   <HoverPreview>
 *     <a href="/work/nodi" data-preview="/work/nodi.webp">Nodi Coffee</a>
 *     <a href="/work/padma" data-preview="/video/padma.mp4" data-preview-label="Film">Padma Riverfront</a>
 *   </HoverPreview>
 *
 * The preview is decoration: links keep their text and work as normal, and nothing shows on touch screens.
 */
export default function HoverPreview({
  children,
  className = "",
  style,
  width = 320,
  aspect = "4 / 3",
  radius = 10,
  offset = [24, -24],
  smoothing = 0.16,
  tilt = 10,
  swap = "wipe",
  showOnFocus = true,
  zIndex = 60,
}: HoverPreviewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const root = rootRef.current;
    const box = boxRef.current;
    const stack = stackRef.current;
    const tag = tagRef.current;
    if (!root || !box || !stack || !tag) return;
    const fine = window.matchMedia("(any-pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Warm the cache so the first hover doesn't wait for the network.
    const warm = () =>
      root.querySelectorAll<HTMLElement>("[data-preview]").forEach((el) => {
        const src = el.dataset.preview;
        if (src && !isVideo(src)) {
          const img = new Image();
          img.decoding = "async";
          img.src = src;
        }
      });
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    if (idle) idle(warm);
    else setTimeout(warm, 600);

    const pos = { x: 0, y: 0, tx: 0, ty: 0, vx: 0 };
    let current: string | null = null;
    let shown = false;
    let raf = 0;
    let placed = false;

    const show = (on: boolean) => {
      if (on === shown) return;
      shown = on;
      box.style.opacity = on ? "1" : "0";
      box.style.setProperty("--s", on ? "1" : "0.6");
      if (on) loop();
    };

    const setMedia = (src: string, label: string) => {
      if (src === current) return;
      current = src;
      tag.textContent = label;
      tag.style.display = label ? "" : "none";
      let layer: HTMLElement;
      if (isVideo(src)) {
        const v = document.createElement("video");
        v.src = src;
        v.muted = true;
        v.loop = true;
        v.playsInline = true;
        v.autoplay = !reduced;
        if (!reduced) v.play().catch(() => {});
        layer = v;
      } else {
        const img = document.createElement("img");
        img.src = src;
        img.alt = "";
        img.decoding = "async";
        layer = img;
      }
      layer.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;";
      const old = Array.from(stack.children) as HTMLElement[];
      stack.appendChild(layer);
      const done = () => old.forEach((o) => o.remove());
      if (reduced || !old.length) return done();
      const frames =
        swap === "wipe"
          ? [{ clipPath: "inset(100% 0 0 0)", transform: "scale(1.15)" }, { clipPath: "inset(0 0 0 0)", transform: "scale(1)" }]
          : [{ opacity: 0 }, { opacity: 1 }];
      layer.animate(frames, { duration: 480, easing: "cubic-bezier(.22,1,.36,1)" }).finished.then(done, done);
    };

    const loop = () => {
      cancelAnimationFrame(raf);
      const step = () => {
        const k = reduced ? 1 : Math.max(0.02, Math.min(1, smoothing));
        const nx = pos.x + (pos.tx - pos.x) * k;
        pos.vx = pos.vx * 0.8 + (nx - pos.x) * 0.2;
        pos.x = nx;
        pos.y += (pos.ty - pos.y) * k;
        const rot = reduced || !tilt ? 0 : Math.max(-tilt, Math.min(tilt, pos.vx * 0.6));
        box.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${rot}deg)`;
        const settled = Math.abs(pos.tx - pos.x) < 0.1 && Math.abs(pos.ty - pos.y) < 0.1 && Math.abs(pos.vx) < 0.01;
        if (shown || !settled) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const place = (x: number, y: number) => {
      const w = box.offsetWidth;
      const h = box.offsetHeight;
      // Flip to the other side near the right or top edge so the preview stays on screen.
      let tx = x + offset[0];
      let ty = y + offset[1] - h;
      if (tx + w > window.innerWidth - 8) tx = x - offset[0] - w;
      if (ty < 8) ty = y - offset[1];
      pos.tx = tx;
      pos.ty = ty;
      if (!placed || !shown) {
        pos.x = tx;
        pos.y = ty;
        placed = true;
      }
    };

    const targetOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-preview]") : null);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = targetOf(e.target);
      if (el && root.contains(el)) {
        setMedia(el.dataset.preview!, el.dataset.previewLabel ?? "");
        place(e.clientX, e.clientY);
        show(true);
      } else {
        place(e.clientX, e.clientY);
        show(false);
      }
    };
    const onLeave = () => show(false);
    const onFocus = (e: FocusEvent) => {
      const el = targetOf(e.target);
      if (!el || !el.matches(":focus-visible")) return;
      const r = el.getBoundingClientRect();
      setMedia(el.dataset.preview!, el.dataset.previewLabel ?? "");
      placed = false;
      place(Math.min(r.right, window.innerWidth - 40), r.top + r.height / 2);
      show(true);
    };
    const onBlur = () => show(false);
    const onScroll = () => shown && show(false);

    if (fine) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      window.addEventListener("scroll", onScroll, { passive: true });
    }
    if (showOnFocus) {
      root.addEventListener("focusin", onFocus);
      root.addEventListener("focusout", onBlur);
    }
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("focusout", onBlur);
      window.removeEventListener("scroll", onScroll);
      stack.replaceChildren();
    };
  }, [mounted, smoothing, tilt, swap, showOnFocus, offset[0], offset[1]]);

  const preview = (
    <div
      ref={boxRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        width,
        aspectRatio: aspect,
        zIndex,
        pointerEvents: "none",
        opacity: 0,
        transition: "opacity .25s ease",
        willChange: "transform",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: radius,
          overflow: "hidden",
          background: "#1a1a1a",
          boxShadow: "0 24px 60px rgba(0,0,0,.35)",
          transform: "scale(var(--s, .6))",
          transition: "transform .45s cubic-bezier(.22,1,.36,1)",
        }}
      >
        <div ref={stackRef} style={{ position: "absolute", inset: 0 }} />
        <span
          ref={tagRef}
          style={{
            position: "absolute",
            left: 10,
            bottom: 10,
            padding: "4px 9px",
            borderRadius: 99,
            background: "rgba(0,0,0,.6)",
            color: "#fff",
            font: "600 12px/1.2 system-ui, sans-serif",
            display: "none",
          }}
        />
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={className} style={style}>
      {children}
      {mounted ? createPortal(preview, document.body) : null}
    </div>
  );
}
