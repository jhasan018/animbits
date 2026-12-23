"use client";

import { createElement, useEffect, useRef, type ComponentPropsWithoutRef, type CSSProperties, type ElementType, type ReactNode } from "react";

type MagneticOwnProps<T extends ElementType> = {
  children: ReactNode;
  /** Element to render: "button" (default), "a", "div"… Other props pass through. */
  as?: T;
  /** How far the element follows the cursor, as a share of the cursor's distance from its centre (0–1). */
  strength?: number;
  /** The label inside moves this much more than the element, for depth. 0 = moves with it. */
  innerStrength?: number;
  /** Extra distance around the element where the pull starts, in px. */
  area?: number;
  className?: string;
  style?: CSSProperties;
};

type MagneticButtonProps<T extends ElementType> = MagneticOwnProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof MagneticOwnProps<T>>;

/**
 * A button (or link, or icon) that's pulled toward the cursor when it comes close, and springs back
 * when it leaves. The label moves a little further than the button. Only with a mouse; nothing moves
 * on touch screens or with reduced motion.
 */
export default function MagneticButton<T extends ElementType = "button">({
  children,
  as,
  strength = 0.35,
  innerStrength = 0.15,
  area = 40,
  className = "",
  style,
  ...rest
}: MagneticButtonProps<T>) {
  const ref = useRef<HTMLElement>(null);
  const innerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const inner = innerRef.current;
    if (!el || !inner) return;
    if (!window.matchMedia("(any-pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let pulled = false;
    let mx = 0, my = 0;
    let visible = false;

    const settle = "transform .7s cubic-bezier(.34,1.56,.64,1)";
    const follow = "transform .18s cubic-bezier(.22,1,.36,1)";
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      // Measure from the element's resting place, not where it has been pulled to.
      const cur = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      const cx = r.left - cur.m41 + r.width / 2, cy = r.top - cur.m42 + r.height / 2;
      const dx = mx - cx, dy = my - cy;
      const inside = Math.abs(dx) < r.width / 2 + area && Math.abs(dy) < r.height / 2 + area;
      if (inside) {
        if (!pulled) {
          el.style.transition = inner.style.transition = follow;
          pulled = true;
        }
        el.style.transform = `translate3d(${(dx * strength).toFixed(1)}px, ${(dy * strength).toFixed(1)}px, 0)`;
        // Keep the label inside the button: at most a quarter of its size off centre.
        const lim = Math.min(r.width, r.height) * 0.25;
        const ix = Math.max(-lim, Math.min(lim, dx * innerStrength));
        const iy = Math.max(-lim, Math.min(lim, dy * innerStrength));
        inner.style.transform = `translate3d(${ix.toFixed(1)}px, ${iy.toFixed(1)}px, 0)`;
      } else if (pulled) {
        pulled = false;
        el.style.transition = inner.style.transition = settle;
        el.style.transform = inner.style.transform = "";
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!visible || e.pointerType !== "mouse") return;
      mx = e.clientX;
      my = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      el.style.transform = inner.style.transform = el.style.transition = inner.style.transition = "";
    };
  }, [strength, innerStrength, area]);

  return createElement(
    as ?? "button",
    { ...(as ? null : { type: "button" }), ...rest, ref, className, style: { display: "inline-block", willChange: "transform", ...style } },
    <span ref={innerRef} style={{ display: "inline-block", willChange: "transform", pointerEvents: "none" }}>
      {children}
    </span>,
  );
}
