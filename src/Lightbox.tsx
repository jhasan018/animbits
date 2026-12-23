"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";

export type LightboxImage = {
  /** Full-size picture shown when open. */
  src: string;
  /** Smaller picture for the grid. Defaults to `src`. */
  thumb?: string;
  alt: string;
  caption?: string;
};

type LightboxProps = {
  images: LightboxImage[];
  /** Class for the thumbnail grid (columns, gap). A simple responsive grid is used otherwise. */
  className?: string;
  style?: CSSProperties;
  /** Class for each thumbnail button. */
  thumbClassName?: string;
  /** Aspect ratio of the thumbnails. */
  thumbAspect?: string;
  /** Background of the open view. */
  backdrop?: string;
  /** Zoom level for double-click / double-tap. */
  zoom?: number;
  /** Labels, e.g. in Bangla. */
  labels?: { close?: string; next?: string; prev?: string; of?: string };
  zIndex?: number;
};

type Rect = { x: number; y: number; w: number; h: number };

/**
 * A thumbnail grid whose pictures grow into a full-screen view from where they sit.
 * Swipe or use the arrows to move between pictures, swipe down or press Escape to close
 * (it shrinks back into its thumbnail), double-click or pinch to zoom, drag to look around.
 */
export default function Lightbox({
  images,
  className = "",
  style,
  thumbClassName = "",
  thumbAspect = "4 / 3",
  backdrop = "rgba(8,8,8,.94)",
  zoom = 2.5,
  labels = {},
  zIndex = 1000,
}: LightboxProps) {
  const L = { close: "Close", next: "Next picture", prev: "Previous picture", of: "of", ...labels };
  const [index, setIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const uiRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const sizes = useRef(new Map<string, [number, number]>());
  const view = useRef({ x: 0, y: 0, z: 1 });
  const n = images.length;

  useEffect(() => setMounted(true), []);
  const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Where the picture sits when fitted to the screen.
  const fit = useCallback((i: number): Rect => {
    const W = window.innerWidth, H = window.innerHeight;
    const pad = W < 640 ? 0 : 48, top = W < 640 ? 56 : 64, bottom = W < 640 ? 72 : 80;
    const [nw, nh] = sizes.current.get(images[i].src) ?? (() => {
      const t = thumbs.current[i]?.querySelector("img");
      return t && t.naturalWidth ? [t.naturalWidth, t.naturalHeight] : [4, 3];
    })();
    const aw = W - pad * 2, ah = H - top - bottom;
    const s = Math.min(aw / nw, ah / nh);
    const w = nw * s, h = nh * s;
    return { x: (W - w) / 2, y: top + (ah - h) / 2, w, h };
  }, [images]);

  const place = (i: number) => {
    const img = imgRef.current;
    if (!img) return;
    const r = fit(i);
    Object.assign(img.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  };
  const applyView = (animate = false) => {
    const img = imgRef.current;
    if (!img) return;
    const v = view.current;
    img.style.transition = animate ? "transform .35s cubic-bezier(.22,1,.36,1)" : "none";
    img.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.z})`;
  };
  // Transform that maps the fitted picture onto thumbnail i (for growing out of / back into it).
  const fromThumb = (i: number) => {
    const t = thumbs.current[i]?.getBoundingClientRect();
    const r = fit(i);
    if (!t) return "scale(.9)";
    const s = Math.max(t.width / r.w, t.height / r.h);
    return `translate3d(${t.left + t.width / 2 - (r.x + r.w / 2)}px, ${t.top + t.height / 2 - (r.y + r.h / 2)}px, 0) scale(${s})`;
  };
  const thumbClip = (i: number) => {
    const t = thumbs.current[i]?.getBoundingClientRect();
    const r = fit(i);
    if (!t) return "inset(0)";
    const s = Math.max(t.width / r.w, t.height / r.h);
    const cw = (r.w - t.width / s) / 2, ch = (r.h - t.height / s) / 2;
    return `inset(${ch}px ${cw}px round ${8 / s}px)`;
  };

  const open = (i: number) => {
    closingRef.current = false;
    view.current = { x: 0, y: 0, z: 1 };
    setIndex(i);
  };

  const close = useCallback(() => {
    if (index == null || closingRef.current) return;
    closingRef.current = true;
    const img = imgRef.current, bg = bgRef.current, ui = uiRef.current;
    const done = () => {
      returnTo.current = index;
      setIndex(null);
      closingRef.current = false;
    };
    if (!img || reduced()) return done();
    const v = view.current;
    const cur = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.z})`;
    bg?.animate([{ opacity: getComputedStyle(bg).opacity }, { opacity: 0 }], { duration: 380, fill: "forwards" });
    ui?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" });
    img.style.transition = "none";
    img
      .animate([{ transform: cur, clipPath: "inset(0 round 0px)" }, { transform: fromThumb(index), clipPath: thumbClip(index) }], { duration: 420, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" })
      .finished.then(done, done);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  const go = useCallback(
    (dir: 1 | -1) => {
      if (index == null || n < 2) return;
      const next = (index + dir + n) % n;
      const img = imgRef.current;
      view.current = { x: 0, y: 0, z: 1 };
      if (!img || reduced()) return setIndex(next);
      const W = window.innerWidth;
      img.style.transition = "none";
      img.animate([{ transform: img.style.transform || "none", opacity: 1 }, { transform: `translate3d(${-dir * W * 0.35}px,0,0) scale(.96)`, opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" }).finished.then(() => {
        img.getAnimations().forEach((a) => a.cancel());
        setIndex(next);
        requestAnimationFrame(() => {
          const el = imgRef.current;
          el?.animate([{ transform: `translate3d(${dir * W * 0.35}px,0,0) scale(.96)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" });
        });
      });
    },
    [index, n],
  );

  // Open animation, keys, scroll lock, focus.
  useEffect(() => {
    if (index == null) return;
    const img = imgRef.current, bg = bgRef.current, root = rootRef.current;
    if (!img || !root) return;
    place(index);
    applyView();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index != null]);

  const firstOpen = useRef(true);
  const returnTo = useRef<number | null>(null);
  useEffect(() => {
    if (index == null) {
      firstOpen.current = true;
      // The thumbnail is visible again now, so it can take focus back.
      if (returnTo.current != null) thumbs.current[returnTo.current]?.focus({ preventScroll: true });
      returnTo.current = null;
      return;
    }
    const img = imgRef.current, bg = bgRef.current;
    if (!img) return;
    place(index);
    applyView();
    if (firstOpen.current) {
      firstOpen.current = false;
      rootRef.current?.querySelector<HTMLButtonElement>(".ab-lb-close")?.focus({ preventScroll: true });
      if (!reduced()) {
        bg?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380 });
        img.animate([{ transform: fromThumb(index), clipPath: thumbClip(index) }, { transform: "none", clipPath: "inset(0 round 0px)" }], { duration: 520, easing: "cubic-bezier(.22,1,.36,1)" });
      }
    }
    // Learn the real size once the full picture loads, then refit.
    const src = images[index].src;
    if (!sizes.current.has(src)) {
      const pre = new Image();
      pre.onload = () => {
        sizes.current.set(src, [pre.naturalWidth, pre.naturalHeight]);
        place(index);
      };
      pre.src = src;
    }
    // Warm the neighbours.
    [1, -1].forEach((d) => {
      const im = new Image();
      im.src = images[(index + d + n) % n].src;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  useEffect(() => {
    if (index == null) return;
    const root = rootRef.current!;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Tab") {
        const f = Array.from(root.querySelectorAll<HTMLElement>("button"));
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        return;
      } else return;
      e.preventDefault();
    };
    const onResize = () => place(index);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, go, close]);

  // Gestures: swipe sideways to move, swipe down to close, pinch / double-click to zoom, drag to pan when zoomed.
  useEffect(() => {
    if (index == null) return;
    const stage = rootRef.current?.querySelector<HTMLElement>(".ab-lb-stage");
    const img = imgRef.current, bg = bgRef.current;
    if (!stage || !img) return;
    const pts = new Map<number, { x: number; y: number }>();
    let start: { x: number; y: number; vx: number; vy: number; z: number; d: number; t: number } | null = null;
    let mode: "none" | "swipe" | "down" | "pan" | "pinch" = "none";
    let lastTap = 0;
    const v = view.current;

    const clampPan = () => {
      const r = fit(index);
      const mx = Math.max(0, (r.w * v.z - window.innerWidth) / 2 + 20), my = Math.max(0, (r.h * v.z - window.innerHeight) / 2 + 20);
      v.x = Math.max(-mx - (r.w * (v.z - 1)) / 2, Math.min(mx + (r.w * (v.z - 1)) / 2, v.x));
      v.y = Math.max(-my - (r.h * (v.z - 1)) / 2, Math.min(my + (r.h * (v.z - 1)) / 2, v.y));
    };
    const zoomAt = (z: number, cx: number, cy: number) => {
      const r = fit(index);
      const ox = cx - (r.x + r.w / 2), oy = cy - (r.y + r.h / 2);
      // Keep the point under the cursor in place.
      v.x = ox - ((ox - v.x) / v.z) * z;
      v.y = oy - ((oy - v.y) / v.z) * z;
      v.z = z;
      if (z === 1) v.x = v.y = 0;
      clampPan();
      applyView(true);
    };

    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("button")) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage.setPointerCapture(e.pointerId);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        start = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, vx: v.x, vy: v.y, z: v.z, d: Math.hypot(a.x - b.x, a.y - b.y), t: performance.now() };
        mode = "pinch";
      } else {
        start = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, z: v.z, d: 0, t: performance.now() };
        mode = "none";
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!pts.has(e.pointerId) || !start) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (mode === "pinch" && pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const z = Math.max(1, Math.min(zoom * 1.6, start.z * (d / start.d)));
        const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
        const r = fit(index);
        const ox = start.x - (r.x + r.w / 2), oy = start.y - (r.y + r.h / 2);
        v.z = z;
        v.x = ox - ((ox - start.vx) / start.z) * z + (cx - start.x);
        v.y = oy - ((oy - start.vy) / start.z) * z + (cy - start.y);
        applyView();
        return;
      }
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (mode === "none" && Math.hypot(dx, dy) > 8) mode = v.z > 1.01 ? "pan" : Math.abs(dx) > Math.abs(dy) ? "swipe" : dy > 0 ? "down" : "none";
      if (mode === "pan") {
        v.x = start.vx + dx;
        v.y = start.vy + dy;
        clampPan();
        applyView();
      } else if (mode === "swipe") {
        img.style.transition = "none";
        img.style.transform = `translate3d(${dx}px,0,0)`;
      } else if (mode === "down") {
        const k = Math.max(0, dy);
        img.style.transition = "none";
        img.style.transform = `translate3d(${dx * 0.5}px, ${k}px, 0) scale(${Math.max(0.7, 1 - k / 1200)})`;
        if (bg) bg.style.opacity = String(Math.max(0.2, 1 - k / 500));
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      const fast = performance.now() - start.t < 300;
      if (mode === "pinch") {
        if (pts.size < 2) {
          if (v.z < 1.05) zoomAt(1, 0, 0);
          mode = "none";
          start = null;
        }
        return;
      }
      if (mode === "swipe") {
        if (Math.abs(dx) > window.innerWidth * 0.18 || (fast && Math.abs(dx) > 40)) go(dx < 0 ? 1 : -1);
        else applyView(true);
      } else if (mode === "down") {
        if (dy > 140 || (fast && dy > 60)) {
          v.x = dx * 0.5;
          v.y = dy;
          v.z = Math.max(0.7, 1 - dy / 1200);
          close();
        } else {
          applyView(true);
          if (bg) bg.style.opacity = "";
        }
      } else if (mode === "none") {
        // Double tap / double click toggles zoom at that point.
        const now = performance.now();
        if (now - lastTap < 300) {
          zoomAt(v.z > 1.01 ? 1 : zoom, e.clientX, e.clientY);
          lastTap = 0;
        } else lastTap = now;
      }
      mode = "none";
      start = null;
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomAt(Math.max(1, Math.min(zoom * 1.6, v.z * Math.exp(-e.deltaY * 0.01))), e.clientX, e.clientY);
    };
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("wheel", onWheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, go, close, zoom]);

  const cur = index != null ? images[index] : null;
  const btn: CSSProperties = { width: 44, height: 44, borderRadius: "50%", border: 0, background: "rgba(255,255,255,.12)", color: "#fff", display: "grid", placeItems: "center", cursor: "pointer" };

  const overlay =
    cur && index != null ? (
      <div ref={rootRef} role="dialog" aria-modal="true" aria-label={cur.alt} style={{ position: "fixed", inset: 0, zIndex }}>
        <div ref={bgRef} style={{ position: "absolute", inset: 0, background: backdrop }} />
        <div className="ab-lb-stage" style={{ position: "absolute", inset: 0, touchAction: "none", cursor: view.current.z > 1 ? "grab" : "zoom-in" }}>
          <img
            ref={imgRef}
            key={cur.src}
            src={cur.src}
            alt={cur.alt}
            draggable={false}
            style={{ position: "absolute", objectFit: "contain", userSelect: "none", willChange: "transform" }}
          />
        </div>
        <div ref={uiRef} style={{ position: "absolute", inset: 0, pointerEvents: "none", color: "#fff" }}>
          <div style={{ position: "absolute", left: 16, top: 16, fontSize: 14, opacity: 0.8 }} aria-live="polite">
            {index + 1} {L.of} {n}
          </div>
          <button type="button" className="ab-lb-close" aria-label={L.close} onClick={close} style={{ ...btn, position: "absolute", right: 12, top: 10, pointerEvents: "auto" }}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          {n > 1 ? (
            <>
              <button type="button" aria-label={L.prev} onClick={() => go(-1)} style={{ ...btn, position: "absolute", left: 12, top: "50%", marginTop: -22, pointerEvents: "auto" }}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
              </button>
              <button type="button" aria-label={L.next} onClick={() => go(1)} style={{ ...btn, position: "absolute", right: 12, top: "50%", marginTop: -22, pointerEvents: "auto" }}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
              </button>
            </>
          ) : null}
          {cur.caption ? (
            <p style={{ position: "absolute", left: 16, right: 16, bottom: 18, margin: 0, textAlign: "center", fontSize: 15 }}>{cur.caption}</p>
          ) : null}
        </div>
      </div>
    ) : null;

  return (
    <div
      className={className}
      style={className ? style : { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 12, ...style }}
    >
      {images.map((im, i) => (
        <button
          key={im.src + i}
          ref={(el) => {
            thumbs.current[i] = el;
          }}
          type="button"
          className={thumbClassName}
          aria-label={`${im.alt}. Open full size`}
          onClick={() => open(i)}
          style={{
            padding: 0,
            border: 0,
            background: "none",
            cursor: "zoom-in",
            borderRadius: 8,
            overflow: "hidden",
            aspectRatio: thumbAspect,
            visibility: index === i ? "hidden" : undefined,
          }}
        >
          <img src={im.thumb ?? im.src} alt="" loading="lazy" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        </button>
      ))}
      {mounted && overlay ? createPortal(overlay, document.body) : null}
    </div>
  );
}
