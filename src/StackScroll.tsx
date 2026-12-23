"use client";

import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type StackScrollProps = {
  /** The cards, first to last. Give them a background; their height sets the pace. */
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Distance from the top of the screen where cards stop, in px (leave room for a sticky header). */
  top?: number;
  /** How much of each earlier card still peeks out above the next, in px. */
  peek?: number;
  /** How much a card shrinks for each card stacked on it (0–0.15). */
  shrink?: number;
  /** How much a covered card darkens (0–1). */
  dim?: number;
  /** Space between cards before they stack, in px. */
  gap?: number;
};

/**
 * Cards that pin near the top of the screen and stack on top of each other as you scroll,
 * the earlier ones shrinking and dimming behind. Plain CSS sticky does the pinning; a little script
 * adds the depth. Reduced motion keeps the stacking without the shrink.
 */
export default function StackScroll({ children, className = "", style, top = 80, peek = 14, shrink = 0.05, dim = 0.35, gap = 32 }: StackScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const cards = Children.toArray(children);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wraps = Array.from(root.children).filter((c) => (c as HTMLElement).dataset.abStack !== undefined) as HTMLElement[];
    let raf = 0;
    const paint = () => {
      raf = 0;
      const rects = wraps.map((w) => w.getBoundingClientRect());
      wraps.forEach((w, i) => {
        // How far the following cards have slid over this one, added up (1 = one full card on top).
        let covered = 0;
        for (let j = i + 1; j < wraps.length; j++) {
          const stickAt = top + j * peek;
          const h = rects[i].height || 1;
          covered += Math.max(0, Math.min(1, (stickAt + h - rects[j].top) / h));
        }
        const inner = w.firstElementChild as HTMLElement | null;
        if (!inner) return;
        inner.style.transform = covered ? `scale(${(1 - shrink * covered).toFixed(4)})` : "";
        inner.style.filter = covered ? `brightness(${(1 - dim * Math.min(1, covered)).toFixed(3)})` : "";
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    paint();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [top, peek, shrink, dim, cards.length]);

  return (
    <div ref={ref} className={className} style={{ display: "grid", gap, ...style }}>
      {cards.map((c, i) => (
        <div key={i} data-ab-stack="" style={{ position: "sticky", top: top + i * peek }}>
          <div style={{ transformOrigin: "50% 0", willChange: "transform" }}>{c}</div>
        </div>
      ))}
    </div>
  );
}
