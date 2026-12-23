"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type ProductLoupeProps = {
  /** The picture shown on the page. */
  src: string;
  alt: string;
  /** A larger version for the close-up. Loaded only the first time someone zooms. Defaults to `src`. */
  zoomSrc?: string;
  /** How much the close-up magnifies. */
  zoom?: number;
  /** "lens": a round magnifier follows the cursor. "inner": the whole picture zooms and follows the cursor. */
  mode?: "lens" | "inner";
  /** Diameter of the lens, in px. */
  lensSize?: number;
  className?: string;
  style?: CSSProperties;
  /** Corner radius of the picture, in px. */
  radius?: number;
};

/**
 * A magnifier for product photos. With a mouse, a round lens (or the whole picture) follows the cursor.
 * On touch screens, tap to zoom in, drag to look around, tap again to zoom out. Keyboards: Enter zooms,
 * the arrow keys move around, Escape zooms out. The big image loads only when it's first needed.
 */
export default function ProductLoupe({
  src,
  alt,
  zoomSrc,
  zoom = 2.5,
  mode = "lens",
  lensSize = 200,
  className = "",
  style,
  radius = 12,
}: ProductLoupeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const [big, setBig] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [on, setOn] = useState(false);
  const hiSrc = zoomSrc ?? src;

  useEffect(() => {
    const root = rootRef.current;
    const lens = lensRef.current;
    if (!root || !lens) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let loaded = false;
    const load = () => {
      if (loaded) return;
      loaded = true;
      setLoading(true);
      const im = new Image();
      im.onload = () => {
        setBig(hiSrc);
        setLoading(false);
      };
      im.onerror = () => setLoading(false);
      im.src = hiSrc;
    };

    // Where we look, 0..1, eased toward the target.
    const s = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, px: 0, py: 0 };
    let active = false, raf = 0;
    const paint = () => {
      const W = root.clientWidth, H = root.clientHeight;
      if (mode === "lens") {
        const L = lensSize;
        const cx = s.x * W, cy = s.y * H;
        lens.style.transform = `translate3d(${(cx - L / 2).toFixed(1)}px, ${(cy - L / 2).toFixed(1)}px, 0)`;
        lens.style.backgroundSize = `${W * zoom}px ${H * zoom}px`;
        lens.style.backgroundPosition = `${(-cx * zoom + L / 2).toFixed(1)}px ${(-cy * zoom + L / 2).toFixed(1)}px`;
      } else {
        lens.style.backgroundSize = `${W * zoom}px ${H * zoom}px`;
        lens.style.backgroundPosition = `${(-s.x * (W * zoom - W)).toFixed(1)}px ${(-s.y * (H * zoom - H)).toFixed(1)}px`;
      }
    };
    const loop = () => {
      const k = reduced ? 1 : 0.25;
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      paint();
      if (active && (Math.abs(s.tx - s.x) > 0.0005 || Math.abs(s.ty - s.y) > 0.0005)) raf = requestAnimationFrame(loop);
      else raf = 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const show = (v: boolean) => {
      active = v;
      setOn(v);
      if (v) {
        load();
        kick();
      }
    };
    const at = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    };

    // Mouse: hover to magnify.
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const p = at(e);
      s.x = s.tx = p.x;
      s.y = s.ty = p.y;
      show(true);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse") {
        const p = at(e);
        s.tx = p.x;
        s.ty = p.y;
        kick();
      } else if (active && drag) {
        // Touch: drag to look around (moving the finger right shows more of the left side, like a map).
        const r = root.getBoundingClientRect();
        s.tx = Math.min(1, Math.max(0, drag.x - (e.clientX - drag.cx) / r.width));
        s.ty = Math.min(1, Math.max(0, drag.y - (e.clientY - drag.cy) / r.height));
        drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.cx, e.clientY - drag.cy));
        kick();
      }
    };
    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === "mouse") show(false);
    };
    // Touch: tap toggles, drag pans.
    let drag: { cx: number; cy: number; x: number; y: number; moved: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse") return;
      drag = { cx: e.clientX, cy: e.clientY, x: s.tx, y: s.ty, moved: 0 };
      if (active) root.setPointerCapture(e.pointerId);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType === "mouse" || !drag) return;
      const tap = drag.moved < 8;
      drag = null;
      if (!tap) return;
      if (active) show(false);
      else {
        const p = at(e);
        s.x = s.tx = p.x;
        s.y = s.ty = p.y;
        show(true);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const step = 0.1;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (!active) {
          s.x = s.tx = 0.5;
          s.y = s.ty = 0.5;
        }
        show(!active);
        return;
      }
      if (e.key === "Escape" && active) return show(false);
      if (!active) return;
      if (e.key === "ArrowLeft") s.tx = Math.max(0, s.tx - step);
      else if (e.key === "ArrowRight") s.tx = Math.min(1, s.tx + step);
      else if (e.key === "ArrowUp") s.ty = Math.max(0, s.ty - step);
      else if (e.key === "ArrowDown") s.ty = Math.min(1, s.ty + step);
      else return;
      e.preventDefault();
      kick();
    };
    const onBlur = () => show(false);

    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("keydown", onKey);
    root.addEventListener("blur", onBlur);
    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("keydown", onKey);
      root.removeEventListener("blur", onBlur);
    };
  }, [hiSrc, zoom, mode, lensSize]);

  const lensStyle: CSSProperties =
    mode === "lens"
      ? {
          position: "absolute",
          left: 0,
          top: 0,
          width: lensSize,
          height: lensSize,
          borderRadius: "50%",
          boxShadow: "0 12px 40px rgba(0,0,0,.28), inset 0 0 0 2px rgba(255,255,255,.85)",
          transition: "opacity .25s ease, scale .35s cubic-bezier(.34,1.56,.64,1)",
          opacity: on ? 1 : 0,
          scale: on ? "1" : "0.4",
        }
      : { position: "absolute", inset: 0, transition: "opacity .3s ease", opacity: on ? 1 : 0 };

  return (
    <div
      ref={rootRef}
      className={className}
      tabIndex={0}
      role="img"
      aria-label={`${alt}. Press Enter to zoom, arrow keys to move around.`}
      style={{
        position: "relative",
        overflow: mode === "inner" ? "hidden" : "visible",
        borderRadius: radius,
        cursor: on ? (mode === "lens" ? "none" : "zoom-out") : "zoom-in",
        touchAction: on ? "none" : "pan-y",
        userSelect: "none",
        ...style,
      }}
    >
      <img src={src} alt="" draggable={false} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", borderRadius: radius }} />
      <div
        ref={lensRef}
        aria-hidden="true"
        style={{
          ...lensStyle,
          pointerEvents: "none",
          backgroundImage: `url("${big ?? src}")`,
          backgroundRepeat: "no-repeat",
          backgroundColor: "#fff",
          borderRadius: mode === "lens" ? "50%" : radius,
          zIndex: 2,
        }}
      />
      {loading && on ? (
        <span
          aria-hidden="true"
          style={{ position: "absolute", right: 10, top: 10, width: 16, height: 16, borderRadius: "50%", border: "2px solid rgba(0,0,0,.2)", borderTopColor: "#111", animation: "ab-loupe-spin .8s linear infinite", zIndex: 3 }}
        />
      ) : null}
      <style href="animbits-product-loupe" precedence="animbits">{`@keyframes ab-loupe-spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
