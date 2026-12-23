"use client";

import { Children, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type StackedCardsProps = {
  /** The cards, top first. Each direct child becomes one card. */
  children: ReactNode;
  className?: string;
  /** Card width, in px. */
  width?: number;
  /** Card height, in px. */
  height?: number;
  /** How many cards peek out behind the top one. */
  visible?: number;
  /** Drag distance (px) that counts as a swipe. */
  threshold?: number;
  /** Swiped cards go to the back of the deck. Off = they are removed. */
  loop?: boolean;
  /** Called after a card is swiped away. */
  onSwipe?: (index: number, direction: "left" | "right") => void;
  /** Accessible name of the deck. */
  label?: string;
};

export default function StackedCards({
  children,
  className = "",
  width = 300,
  height = 400,
  visible = 3,
  threshold = 110,
  loop = true,
  onSwipe,
  label = "Card stack",
}: StackedCardsProps) {
  const cards = Children.toArray(children);
  const n = cards.length;
  // order[0] is the card on top.
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const topRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const flying = useRef(false);
  const onSwipeRef = useRef(onSwipe);
  onSwipeRef.current = onSwipe;
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  useEffect(() => {
    setOrder((o) => (o.length === n && o.every((i) => i < n) ? o : Array.from({ length: n }, (_, i) => i)));
  }, [n]);

  // Throw the top card off-screen, then move it to the back (or drop it).
  const fling = (dir: "left" | "right") => {
    const el = topRef.current;
    if (!el || flying.current || order.length === 0) return;
    flying.current = true;
    const x = (dir === "right" ? 1 : -1) * (window.innerWidth * 0.6 + width);
    el.style.transition = reduced ? "none" : "transform 0.45s cubic-bezier(0.2, 0.7, 0.3, 1), opacity 0.45s";
    el.style.transform = `translate3d(${x}px, -40px, 0) rotate(${dir === "right" ? 28 : -28}deg)`;
    el.style.opacity = "0";
    const done = () => {
      const top = order[0];
      setOrder((o) => (loop ? [...o.slice(1), o[0]] : o.slice(1)));
      onSwipeRef.current?.(top, dir);
      flying.current = false;
    };
    if (reduced) done();
    else window.setTimeout(done, 450);
  };
  const flingRef = useRef(fling);
  flingRef.current = fling;

  // After the deck reorders, clear leftover drag/fling styles (before paint, so nothing flashes).
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    for (const el of Array.from(root.children) as HTMLElement[]) {
      el.style.transition = "none";
      el.style.transform = "";
      el.style.opacity = "";
    }
  }, [order]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let dragging = false;
    let sx = 0;
    let sy = 0;
    let dx = 0;
    let dy = 0;
    let lastX = 0;
    let lastT = 0;
    let vx = 0;
    const onDown = (e: PointerEvent) => {
      const el = topRef.current;
      if (!el || flying.current || !el.contains(e.target as Node)) return;
      dragging = true;
      sx = lastX = e.clientX;
      sy = e.clientY;
      lastT = performance.now();
      dx = dy = vx = 0;
      el.style.transition = "none";
      root.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const el = topRef.current;
      if (!dragging || !el) return;
      const now = performance.now();
      vx = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
      dx = e.clientX - sx;
      dy = e.clientY - sy;
      // Tilt like a card held at the bottom.
      el.style.transform = `translate3d(${dx}px, ${dy * 0.4}px, 0) rotate(${dx * 0.06}deg)`;
    };
    const onUp = () => {
      const el = topRef.current;
      if (!dragging || !el) return;
      dragging = false;
      if (Math.abs(dx) > threshold || Math.abs(vx) > 0.8) {
        flingRef.current(dx + vx * 100 > 0 ? "right" : "left");
      } else {
        el.style.transition = "transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)"; // springy return
        el.style.transform = "";
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") flingRef.current("right");
      else if (e.key === "ArrowLeft") flingRef.current("left");
      else return;
      e.preventDefault();
    };
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("keydown", onKey);
    };
  }, [threshold]);

  // Every card is rendered (hidden ones invisible), so their images are loaded before they come up.
  const shown = order;

  return (
    <div
      ref={rootRef}
      className={className}
      role="region"
      aria-roledescription="carousel"
      aria-label={`${label}. Swipe the top card, or use the left and right arrow keys.`}
      tabIndex={0}
      style={{ position: "relative", width, height: height + visible * 14, touchAction: "pan-y", userSelect: "none" }}
    >
      {shown
        .map((cardIndex, depth) => {
          const behind = Math.min(depth, visible);
          return (
            <div
              key={cardIndex}
              ref={depth === 0 ? topRef : undefined}
              aria-hidden={depth === 0 ? undefined : true}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                width,
                height,
                zIndex: 100 - depth,
                transformOrigin: "50% 100%",
                cursor: depth === 0 ? "grab" : "default",
                pointerEvents: depth === 0 ? "auto" : "none",
              }}
            >
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  transformOrigin: "50% 100%",
                  // Cards behind sit lower, smaller and dimmer; they step forward as the deck moves.
                  transform: `translateY(${behind * 14}px) scale(${1 - behind * 0.05})`,
                  opacity: depth > visible ? 0 : 1,
                  visibility: depth > visible ? "hidden" : "visible",
                  filter: `brightness(${1 - behind * 0.12})`,
                  transition: reduced ? "none" : "transform 0.4s cubic-bezier(0.2, 0.7, 0.3, 1), opacity 0.4s, filter 0.4s",
                }}
              >
                {cards[cardIndex]}
              </div>
            </div>
          );
        })
        .reverse()}
    </div>
  );
}
