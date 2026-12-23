"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export type DockItem = {
  /** Icon content: an SVG, an <img>, or an emoji. It is scaled to fill the tile. */
  icon: ReactNode;
  /** Name shown in the tooltip and read by screen readers. */
  label: string;
  /** Makes the item a link. */
  href?: string;
  /** Makes the item a button (ignored if href is set). */
  onClick?: () => void;
};

type DockProps = {
  items: DockItem[];
  /** Classes for the dock panel (background, border, radius…). */
  className?: string;
  /** Classes for each icon tile. */
  itemClassName?: string;
  /** Tile size at rest, in px. */
  baseSize?: number;
  /** Tile size right under the cursor, in px. */
  maxSize?: number;
  /** How far (px) from the cursor tiles still grow. */
  distance?: number;
  /** Space between tiles, in px. */
  gap?: number;
  /** 0–1, how quickly tiles resize (lower = smoother). */
  smoothing?: number;
};

export default function Dock({
  items,
  className = "",
  itemClassName = "",
  baseSize = 48,
  maxSize = 80,
  distance = 150,
  gap = 10,
  smoothing = 0.25,
}: DockProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const tileRefs = useRef<(HTMLElement | null)[]>([]);
  const [hovered, setHovered] = useState<number | null>(null);
  const padding = Math.round(baseSize * 0.2);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const n = items.length;
    const sizes = new Array<number>(n).fill(baseSize);
    let mouseX: number | null = null;
    let raf = 0;
    let running = false;

    const tick = () => {
      let moving = false;
      for (let i = 0; i < n; i++) {
        const el = tileRefs.current[i];
        if (!el) continue;
        let target = baseSize;
        if (mouseX !== null) {
          const r = el.getBoundingClientRect();
          const d = Math.abs(mouseX - (r.left + r.width / 2));
          if (d < distance) {
            // Cosine bell: smooth peak under the cursor, smooth fall-off to the edge of reach.
            const t = 0.5 + 0.5 * Math.cos((d / distance) * Math.PI);
            target = baseSize + (maxSize - baseSize) * t;
          }
        }
        sizes[i] += (target - sizes[i]) * smoothing;
        if (Math.abs(target - sizes[i]) > 0.1) moving = true;
        const px = `${sizes[i].toFixed(2)}px`;
        el.style.width = px;
        el.style.height = px;
        el.style.fontSize = `${(sizes[i] * 0.55).toFixed(2)}px`;
      }
      if (moving) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const kick = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      mouseX = e.clientX;
      kick();
    };
    const onLeave = () => {
      mouseX = null;
      kick();
    };
    panel.addEventListener("pointermove", onMove);
    panel.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      panel.removeEventListener("pointermove", onMove);
      panel.removeEventListener("pointerleave", onLeave);
    };
  }, [items.length, baseSize, maxSize, distance, smoothing]);

  return (
    <nav
      ref={panelRef}
      className={className}
      aria-label="Dock"
      style={{
        display: "inline-flex",
        alignItems: "flex-end",
        gap,
        padding,
        height: baseSize + padding * 2,
        // Tiles grow upward out of the panel, like the macOS dock.
        overflow: "visible",
      }}
    >
      {items.map((item, i) => {
        const tileStyle = {
          position: "relative" as const,
          display: "grid",
          placeItems: "center",
          width: baseSize,
          height: baseSize,
          fontSize: baseSize * 0.55,
          flexShrink: 0,
          padding: 0,
          border: "none",
          background: "none",
          color: "inherit",
          cursor: "pointer",
          textDecoration: "none",
        };
        const content = (
          <>
            <span aria-hidden="true" style={{ display: "grid", placeItems: "center", width: "100%", height: "100%", lineHeight: 1 }}>
              {item.icon}
            </span>
            <span
              role="tooltip"
              style={{
                position: "absolute",
                bottom: "calc(100% + 10px)",
                left: "50%",
                transform: `translateX(-50%) translateY(${hovered === i ? 0 : 4}px)`,
                opacity: hovered === i ? 1 : 0,
                transition: "opacity 0.15s ease, transform 0.15s ease",
                pointerEvents: "none",
                whiteSpace: "nowrap",
                fontSize: 12,
                lineHeight: 1.2,
                padding: "4px 8px",
                borderRadius: 6,
                background: "rgba(20,20,24,0.92)",
                color: "#fff",
              }}
            >
              {item.label}
            </span>
          </>
        );
        const common = {
          ref: (el: HTMLElement | null) => {
            tileRefs.current[i] = el;
          },
          className: itemClassName,
          "aria-label": item.label,
          style: tileStyle,
          onPointerEnter: () => setHovered(i),
          onPointerLeave: () => setHovered((h) => (h === i ? null : h)),
          onFocus: () => setHovered(i),
          onBlur: () => setHovered((h) => (h === i ? null : h)),
        };
        return item.href ? (
          <a key={i} href={item.href} {...common}>
            {content}
          </a>
        ) : (
          <button key={i} type="button" onClick={item.onClick} {...common}>
            {content}
          </button>
        );
      })}
    </nav>
  );
}
