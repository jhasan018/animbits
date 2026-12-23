"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";

type CoverFlowProps = {
  /** The cards. Each direct child becomes one card. */
  children: ReactNode;
  className?: string;
  /** Card width, in px. */
  cardWidth?: number;
  /** Card height, in px. */
  cardHeight?: number;
  /** Horizontal distance between side cards, in px. */
  spacing?: number;
  /** How far side cards turn away, in degrees. */
  angle?: number;
  /** Mirror reflection under the cards (Chromium and Safari). */
  reflection?: boolean;
  /** Card shown first. */
  initialIndex?: number;
  /** Called when the centred card changes. */
  onChange?: (index: number) => void;
  /** Accessible name of the carousel. */
  label?: string;
};

export default function CoverFlow({
  children,
  className = "",
  cardWidth = 260,
  cardHeight = 340,
  spacing = 150,
  angle = 55,
  reflection = true,
  initialIndex = 0,
  onChange,
  label = "Cover flow",
}: CoverFlowProps) {
  const cards = Children.toArray(children);
  const n = cards.length;
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(Math.min(Math.max(0, initialIndex), Math.max(0, n - 1)));
  const stateRef = useRef({ pos: active, target: active });
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || n === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const st = stateRef.current;
    const clamp = (v: number) => Math.max(0, Math.min(n - 1, v));

    const apply = () => {
      for (let i = 0; i < n; i++) {
        const el = cardRefs.current[i];
        if (!el) continue;
        const o = i - st.pos;
        const a = Math.abs(o);
        // Centre card flat and forward; side cards turn, step back and bunch up.
        const x = Math.sign(o) * (Math.min(a, 1) * spacing * 1.15 + Math.max(0, a - 1) * spacing * 0.55);
        const rot = -Math.sign(o) * Math.min(a, 1) * angle;
        const z = -Math.min(a, 1) * 160 - Math.max(0, a - 1) * 40;
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rot.toFixed(2)}deg)`;
        el.style.zIndex = String(1000 - Math.round(a * 10));
        el.style.opacity = a > 6 ? "0" : "1";
        el.style.filter = `brightness(${(1 - Math.min(a, 3) * 0.12).toFixed(2)})`;
      }
    };

    let raf = 0;
    let running = false;
    let lastReported = Math.round(st.target);
    const tick = () => {
      st.pos += (st.target - st.pos) * (reduced ? 1 : 0.14);
      if (Math.abs(st.target - st.pos) < 0.001) st.pos = st.target;
      apply();
      const r = Math.round(st.pos);
      if (r !== lastReported) {
        lastReported = r;
        setActive(r);
        onChangeRef.current?.(r);
      }
      if (st.pos !== st.target || dragging) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const wake = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const go = (i: number) => {
      st.target = clamp(i);
      wake();
    };

    let dragging = false;
    let startX = 0;
    let startTarget = 0;
    let moved = 0;
    let lastX = 0;
    let lastT = 0;
    let vx = 0;
    let captured = false;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      startX = lastX = e.clientX;
      lastT = performance.now();
      startTarget = st.target;
      moved = 0;
      vx = 0;
      captured = false;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const now = performance.now();
      vx = (e.clientX - lastX) / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
      moved = Math.max(moved, Math.abs(e.clientX - startX));
      // Capture only once it is a real drag: capturing on press would re-target clicks on side cards.
      if (!captured && moved > 4) {
        root.setPointerCapture(e.pointerId);
        captured = true;
      }
      st.target = clamp(startTarget - (e.clientX - startX) / spacing);
      wake();
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      // A quick flick carries on a few cards.
      go(Math.round(st.target - vx * 2.5));
    };
    const onClick = (e: MouseEvent) => {
      if (moved > 6) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const card = (e.target as HTMLElement).closest("[data-cf-index]");
      if (!card) return;
      const i = Number(card.getAttribute("data-cf-index"));
      if (i !== Math.round(st.target)) {
        // Clicking a side card brings it to the centre instead of activating its links.
        e.preventDefault();
        go(i);
      }
    };
    let wheelAcc = 0;
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
      if (!d) return;
      e.preventDefault();
      wheelAcc += d;
      if (Math.abs(wheelAcc) > 40) {
        go(Math.round(st.target) + Math.sign(wheelAcc));
        wheelAcc = 0;
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(Math.round(st.target) + 1);
      else if (e.key === "ArrowLeft") go(Math.round(st.target) - 1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(n - 1);
      else return;
      e.preventDefault();
    };
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("click", onClick, true);
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("keydown", onKey);
    st.pos = st.target = clamp(st.target);
    apply();

    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("click", onClick, true);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("keydown", onKey);
    };
  }, [n, spacing, angle]);

  return (
    <div
      ref={rootRef}
      className={className}
      role="region"
      aria-roledescription="carousel"
      aria-label={`${label}. Use the arrow keys to browse.`}
      tabIndex={0}
      style={{
        position: "relative",
        width: "100%",
        height: cardHeight * (reflection ? 1.6 : 1.25),
        perspective: 1100,
        touchAction: "pan-y",
        userSelect: "none",
        overflow: "hidden",
      }}
    >
      <div style={{ position: "absolute", left: "50%", top: cardHeight * 0.6, transformStyle: "preserve-3d" }}>
        {cards.map((card, i) => (
          <div
            key={i}
            data-cf-index={i}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${n}`}
            aria-current={i === active ? "true" : undefined}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: cardWidth,
              height: cardHeight,
              transform: "translate(-50%, -50%)",
              willChange: "transform",
              cursor: i === active ? "auto" : "pointer",
              ...(reflection
                ? ({ WebkitBoxReflect: "below 6px linear-gradient(transparent 62%, rgba(255,255,255,0.28))" } as Record<string, string>)
                : null),
            }}
          >
            {card}
          </div>
        ))}
      </div>
    </div>
  );
}
