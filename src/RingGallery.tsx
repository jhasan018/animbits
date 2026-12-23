"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type RingItem = {
  src: string;
  alt: string;
  /** Short text under the picture when it is at the front. */
  caption?: string;
};

type RingGalleryProps = {
  items: RingItem[];
  className?: string;
  style?: CSSProperties;
  /** Card width in px. Height follows `aspect`. */
  cardWidth?: number;
  /** Card aspect ratio, e.g. "3 / 4". */
  aspect?: string;
  /** Space between cards around the ring, in px. */
  gap?: number;
  /** Corner radius of the cards, in px. */
  radius?: number;
  /** Seconds per full turn while nobody touches it. 0 turns it off. */
  autoRotate?: number;
  /** Tilt the ring toward the viewer, in degrees, so the far side shows. */
  tilt?: number;
  /** Turn the ring with the mouse wheel or trackpad while the cursor is over it. */
  wheel?: boolean;
  /** Called when a card comes to the front by click, keys or drag. */
  onSelect?: (index: number) => void;
  /** Show the far side of the ring, darkened, through the gaps. */
  showBack?: boolean;
  /** Accessible name of the gallery. */
  label?: string;
};

/**
 * Pictures on a 3D ring. Drag or swipe to spin it (it keeps turning and settles on a card),
 * click a card to bring it to the front, or use the arrow keys.
 */
export default function RingGallery({
  items,
  className = "",
  style,
  cardWidth = 240,
  aspect = "3 / 4",
  gap = 28,
  radius = 14,
  autoRotate = 40,
  tilt = 8,
  wheel = false,
  onSelect,
  showBack = true,
  label = "Gallery",
}: RingGalleryProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const goRef = useRef<(i: number) => void>(() => {});
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;
  const [front, setFront] = useState(0);
  const n = items.length;
  const step = 360 / Math.max(1, n);
  // Radius so neighbouring cards sit `gap` apart around the ring.
  const ringRadius = n > 2 ? (cardWidth + gap) / (2 * Math.tan(Math.PI / n)) : cardWidth;

  useEffect(() => {
    const root = rootRef.current;
    const ring = ringRef.current;
    if (!root || !ring || !n) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let angle = 0; // degrees; the card at the front is round(-angle / step)
    let vel = 0; // degrees per second
    let target: number | null = 0;
    let dragging = false;
    let hovering = false;
    let visible = false;
    let lastInteract = -1e9;
    let shownFront = 0;
    let raf = 0;
    let running = false;
    let last = 0;

    const frontOf = (a: number) => (((Math.round(-a / step) % n) + n) % n);

    const paint = () => {
      ring.style.transform = `translateZ(${-ringRadius}px) rotateX(${-tilt}deg) rotateY(${angle}deg)`;
      for (let i = 0; i < n; i++) {
        const el = cardsRef.current[i];
        if (!el) continue;
        // How far this card is from facing the viewer: 0 at the front, 1 at the back.
        let d = (((i * step + angle) % 360) + 360) % 360;
        if (d > 180) d = 360 - d;
        const k = d / 180;
        el.style.filter = `brightness(${(1 - k * 0.78).toFixed(3)})`;
        el.style.zIndex = String(Math.round((1 - k) * 100));
      }
      const f = frontOf(angle);
      if (f !== shownFront) {
        shownFront = f;
        setFront(f);
      }
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      if (!dragging) {
        if (target !== null) {
          // Spring toward the chosen card.
          const diff = target - angle;
          vel += diff * 120 * dt;
          vel *= Math.pow(0.0008, dt);
          angle += vel * dt;
          if (Math.abs(diff) < 0.05 && Math.abs(vel) < 0.5) {
            angle = target;
            vel = 0;
            selectRef.current?.(frontOf(angle));
            target = null;
          }
        } else if (Math.abs(vel) > 4) {
          // Coast after a throw, then settle on the nearest card.
          angle += vel * dt;
          vel *= Math.pow(0.12, dt);
          if (Math.abs(vel) <= 30) target = Math.round(angle / step) * step;
        } else if (autoRotate > 0 && !reduced && !hovering && now - lastInteract > 2500) {
          angle -= (360 / autoRotate) * dt;
        }
      }
      paint();
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || !visible) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const go = (i: number) => {
      // Shortest way round to card i.
      const want = -i * step;
      const delta = ((((want - angle) % 360) + 540) % 360) - 180;
      target = angle + delta;
      if (reduced) {
        angle = target;
        target = null;
        vel = 0;
        paint();
        selectRef.current?.(i);
      }
      lastInteract = performance.now();
    };
    goRef.current = go;

    // Dragging
    let px = 0;
    let lastX = 0;
    let lastT = 0;
    let moved = 0;
    let pid = -1;
    const degPerPx = 360 / (2 * Math.PI * ringRadius) * 1.1;
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      pid = e.pointerId;
      px = lastX = e.clientX;
      lastT = performance.now();
      moved = 0;
      vel = 0;
      target = null;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      const dx = e.clientX - lastX;
      const now = performance.now();
      moved += Math.abs(dx);
      if (moved > 6 && !root.hasPointerCapture(pid)) root.setPointerCapture(pid);
      angle += dx * degPerPx;
      const dtm = Math.max(1, now - lastT);
      vel = vel * 0.6 + ((dx * degPerPx) / dtm) * 1000 * 0.4;
      lastX = e.clientX;
      lastT = now;
      lastInteract = now;
      if (reduced) paint();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false;
      if (root.hasPointerCapture(pid)) root.releasePointerCapture(pid);
      if (performance.now() - lastT > 80) vel = 0;
      if (Math.abs(vel) <= 30 || reduced) {
        vel = 0;
        target = Math.round(angle / step) * step;
        if (reduced) go(frontOf(target));
      }
      lastInteract = performance.now();
    };
    // A click after a drag shouldn't select the card under the pointer.
    const onClickCapture = (e: MouseEvent) => {
      if (moved > 6) {
        e.stopPropagation();
        e.preventDefault();
      }
    };
    const onWheel = (e: WheelEvent) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      e.preventDefault();
      target = null;
      angle -= d * degPerPx * 0.6;
      vel = 0;
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => (target = Math.round(angle / step) * step), 140);
      lastInteract = performance.now();
      if (reduced) paint();
    };
    let wheelTimer: ReturnType<typeof setTimeout> | undefined;
    const onEnter = () => (hovering = true);
    const onLeave = () => (hovering = false);

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("click", onClickCapture, true);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    if (wheel) root.addEventListener("wheel", onWheel, { passive: false });

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduced) start();
      else stop();
    });
    io.observe(root);
    paint();

    return () => {
      stop();
      io.disconnect();
      clearTimeout(wheelTimer);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("click", onClickCapture, true);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("wheel", onWheel);
    };
  }, [n, step, ringRadius, autoRotate, tilt, wheel]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") goRef.current((front + 1) % n);
    else if (e.key === "ArrowLeft") goRef.current((front - 1 + n) % n);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={rootRef}
      className={className}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={onKey}
      style={{
        position: "relative",
        display: "grid",
        justifyItems: "center",
        gap: 18,
        touchAction: "pan-y",
        userSelect: "none",
        cursor: "grab",
        ...style,
      }}
    >
      <div
        style={{
          perspective: Math.round(ringRadius * 2.4 + cardWidth),
          width: "100%",
          height: `calc(${cardWidth}px / (${aspect}) + ${Math.round(Math.sin((tilt * Math.PI) / 180) * ringRadius * 2 + 40)}px)`,
          display: "grid",
          placeItems: "center",
        }}
      >
      <div ref={ringRef} style={{ position: "relative", width: cardWidth, aspectRatio: aspect, transformStyle: "preserve-3d" }}>
        {items.map((it, i) => (
          <button
            key={it.src + i}
            ref={(el) => {
              cardsRef.current[i] = el;
            }}
            type="button"
            aria-label={it.caption ? `${it.alt}, ${it.caption}` : it.alt}
            aria-current={i === front ? "true" : undefined}
            tabIndex={i === front ? 0 : -1}
            onClick={() => goRef.current(i)}
            style={{
              position: "absolute",
              inset: 0,
              padding: 0,
              border: 0,
              borderRadius: radius,
              overflow: "hidden",
              background: "#222",
              cursor: "inherit",
              backfaceVisibility: showBack ? "visible" : "hidden",
              transform: `rotateY(${i * step}deg) translateZ(${ringRadius}px)`,
              boxShadow: "0 20px 50px rgba(0,0,0,.35)",
            }}
          >
            <img src={it.src} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
          </button>
        ))}
      </div>
      </div>
      <p
        aria-live="polite"
        style={{
          margin: 0,
          textAlign: "center",
          fontWeight: 600,
          fontSize: 15,
          lineHeight: 1.3,
          minHeight: "1.3em",
        }}
      >
        {items[front]?.caption ?? ""}
      </p>
    </div>
  );
}
