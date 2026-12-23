"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type ReactNode } from "react";

/** A copy of the element to fly. Canvases and videos are turned into a still image, since cloning them copies no pixels. */
function snapshot(el: Element): HTMLElement {
  const still = (source: HTMLCanvasElement | HTMLVideoElement) => {
    const img = document.createElement("img");
    try {
      if (source instanceof HTMLCanvasElement) img.src = source.toDataURL();
      else {
        const c = document.createElement("canvas");
        c.width = source.videoWidth || 1;
        c.height = source.videoHeight || 1;
        c.getContext("2d")?.drawImage(source, 0, 0, c.width, c.height);
        img.src = c.toDataURL();
      }
    } catch {
      // Cross-origin pixels can't be read: fly a plain tile instead.
      img.style.background = "rgba(127,127,127,.5)";
    }
    return img;
  };
  if (el instanceof HTMLCanvasElement || el instanceof HTMLVideoElement) return still(el);
  const copy = el.cloneNode(true) as HTMLElement;
  const originals = el.querySelectorAll("canvas, video");
  copy.querySelectorAll("canvas, video").forEach((node, i) => {
    const s = still(originals[i] as HTMLCanvasElement | HTMLVideoElement);
    s.style.cssText = (node as HTMLElement).style.cssText;
    s.className = (node as HTMLElement).className;
    node.replaceWith(s);
  });
  return copy;
}

type FlyOptions = {
  /** The product image (or any element) to fly from. */
  from: Element;
  /** The cart icon (or any element) to land on. */
  to: Element;
  /** Length of the flight, in ms. */
  duration?: number;
  /** How high the arc rises above the straight line, as a share of the distance. */
  arc?: number;
  /** Size of the flying copy when it lands, in px. */
  endSize?: number;
};

/**
 * Flies a copy of `from` along an arc into `to`, shrinking into a circle.
 * Resolves when it lands, so you can add the item and bump the badge then:
 *
 *   await flyToCart({ from: imageRef.current, to: cartRef.current });
 *   setCount((n) => n + 1);
 *
 * With reduced motion it resolves immediately without flying.
 */
export function flyToCart({ from, to, duration = 750, arc = 0.35, endSize = 28 }: FlyOptions): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return Promise.resolve();
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return Promise.resolve();

  const ghost = snapshot(from);
  ghost.removeAttribute("id");
  ghost.setAttribute("aria-hidden", "true");
  ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${a.left}px`,
    top: `${a.top}px`,
    width: `${a.width}px`,
    height: `${a.height}px`,
    margin: "0",
    zIndex: "2147483647",
    pointerEvents: "none",
    objectFit: "cover",
    overflow: "hidden",
    transformOrigin: "0 0",
    willChange: "transform, border-radius, opacity",
    boxShadow: "0 12px 30px rgba(0,0,0,.25)",
  } as CSSStyleDeclaration);
  document.body.appendChild(ghost);

  // A quadratic curve from the image's centre to the cart's centre, bending upward.
  const p0 = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
  const p2 = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  const dist = Math.hypot(p2.x - p0.x, p2.y - p0.y);
  const p1 = { x: (p0.x + p2.x) / 2, y: Math.min(p0.y, p2.y) - dist * arc };
  const endScale = endSize / Math.max(a.width, a.height);
  const frames: Keyframe[] = [];
  const N = 24;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const x = (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x;
    const y = (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y;
    const s = 1 + (endScale - 1) * Math.pow(t, 0.7);
    const tx = x - a.left - (a.width * s) / 2;
    const ty = y - a.top - (a.height * s) / 2;
    frames.push({
      transform: `translate(${tx}px, ${ty}px) scale(${s})`,
      borderRadius: `${Math.min(50, t * 70)}%`,
      opacity: t > 0.92 ? String(1 - (t - 0.92) / 0.08) : "1",
      offset: t,
    });
  }
  const anim = ghost.animate(frames, { duration, easing: "cubic-bezier(0.45, 0, 0.25, 1)", fill: "forwards" });
  return anim.finished.then(
    () => ghost.remove(),
    () => ghost.remove()
  );
}

type CartBadgeProps = {
  /** Number of items. The badge bumps whenever it goes up. */
  count: number;
  /** The cart icon or label. A simple bag icon by default. */
  children?: ReactNode;
  /** Badge colors. */
  color?: string;
  textColor?: string;
  /** What screen readers hear, given the count. */
  label?: (count: number) => string;
  className?: string;
  style?: CSSProperties;
};

const BADGE_CSS = `
.ab-cart{position:relative;display:inline-grid;place-items:center}
.ab-cart-n{position:absolute;top:-6px;right:-8px;min-width:20px;height:20px;padding:0 6px;border-radius:99px;font-size:12px;font-weight:700;line-height:20px;text-align:center;box-sizing:border-box}
.ab-cart[data-bump] .ab-cart-icon{animation:ab-cart-bump .5s cubic-bezier(.34,1.56,.64,1)}
.ab-cart[data-bump] .ab-cart-n{animation:ab-cart-pop .5s cubic-bezier(.34,1.56,.64,1)}
@keyframes ab-cart-bump{30%{transform:scale(1.18) rotate(-6deg)}60%{transform:scale(.96) rotate(3deg)}}
@keyframes ab-cart-pop{0%{transform:scale(.4)}60%{transform:scale(1.3)}}
@media (prefers-reduced-motion:reduce){.ab-cart *{animation:none!important}}
`;

/**
 * A cart icon with a count that bumps when items are added. Give its ref to flyToCart as the target.
 */
export const CartBadge = forwardRef<HTMLSpanElement, CartBadgeProps>(function CartBadge(
  { count, children, color = "#111", textColor = "#fff", label = (n) => `Cart, ${n} ${n === 1 ? "item" : "items"}`, className = "", style },
  ref
) {
  const rootRef = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => rootRef.current as HTMLSpanElement);
  const prev = useRef(count);
  const [announce, setAnnounce] = useState("");
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (count > prev.current) {
      root.removeAttribute("data-bump");
      void root.offsetWidth; // restart the animation
      root.setAttribute("data-bump", "");
    }
    if (count !== prev.current) setAnnounce(label(count));
    prev.current = count;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);
  return (
    <span ref={rootRef} className={`ab-cart ${className}`} style={style}>
      <style href="animbits-cart-badge" precedence="animbits">
        {BADGE_CSS}
      </style>
      <span className="ab-cart-icon" role="img" aria-label={label(count)} style={{ display: "inline-grid" }}>
        {children ?? (
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z" />
            <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
          </svg>
        )}
      </span>
      {count > 0 ? (
        <span className="ab-cart-n" aria-hidden="true" style={{ background: color, color: textColor }}>
          {count}
        </span>
      ) : null}
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", clipPath: "inset(50%)" }} role="status" aria-live="polite">
        {announce}
      </span>
    </span>
  );
});
