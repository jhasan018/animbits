"use client";

import { useEffect, useRef, useState } from "react";

type ContextCursorProps = {
  /** Color of the dot and the label bubble. */
  color?: string;
  /** Color of the label text. */
  textColor?: string;
  /** Diameter of the resting dot, in px. */
  size?: number;
  /** Diameter of the bubble when it shows a label, in px. */
  bubbleSize?: number;
  /** 0–1, how closely the cursor follows the pointer (1 = no lag). */
  smoothing?: number;
  /**
   * Where to hide the system cursor:
   * "targets" (default) only over [data-cursor] elements, "always" everywhere except text fields, "never".
   */
  hideNativeCursor?: "targets" | "always" | "never";
  /** "difference" inverts whatever is underneath (use a white color with it). */
  blendMode?: "normal" | "difference";
  /** Class for the label text (font, size, weight). */
  className?: string;
  zIndex?: number;
};

const TEXT_FIELDS = "input, textarea, select, [contenteditable=''], [contenteditable='true']";

/**
 * A custom cursor that turns into a labeled bubble over elements you mark:
 *
 *   <a data-cursor="View">…</a>          bubble with a label
 *   <div data-cursor>…</div>              bubble without a label
 *   <button data-cursor="Play" data-cursor-stick>  pulled toward the element's centre
 *   <div data-cursor="দেখুন" data-cursor-color="#e11d48">   per-element color
 *   <iframe data-cursor-hide>             hide the custom cursor here
 *
 * Mount it once, e.g. in your root layout. It renders nothing on touch-only devices.
 */
export default function ContextCursor({
  color = "#111111",
  textColor = "#ffffff",
  size = 12,
  bubbleSize = 88,
  smoothing = 0.22,
  hideNativeCursor = "targets",
  blendMode = "normal",
  className = "",
  zIndex = 9999,
}: ContextCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setEnabled(window.matchMedia("(any-pointer: fine)").matches);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const disc = discRef.current;
    const label = labelRef.current;
    if (!enabled || !root || !disc || !label) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const follow = reduced ? 1 : Math.max(0.02, Math.min(1, smoothing));
    const ease = reduced ? "none" : "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.25s";
    disc.style.transition = ease;
    label.style.transition = reduced ? "none" : "opacity 0.2s";

    // Hide the system cursor where the custom one takes over.
    const style = document.createElement("style");
    style.setAttribute("data-animbits-cursor", "");
    if (hideNativeCursor === "targets") style.textContent = "[data-cursor], [data-cursor] * { cursor: none !important; }";
    if (hideNativeCursor === "always")
      style.textContent = `html, html * { cursor: none !important; } :is(${TEXT_FIELDS}), [data-cursor-hide], [data-cursor-hide] * { cursor: auto !important; }`;
    document.head.appendChild(style);

    const rest = size / bubbleSize;
    const pos = { x: -100, y: -100 };
    const target = { x: -100, y: -100 };
    let stickEl: HTMLElement | null = null;
    let active: HTMLElement | null = null;
    let pressed = false;
    let seen = false;
    let raf = 0;
    let running = false;

    const applyScale = () => {
      const grown = !!active;
      const s = (grown ? 1 : rest) * (pressed ? 0.85 : 1);
      disc.style.transform = `scale(${s})`;
    };

    const tick = () => {
      let tx = target.x;
      let ty = target.y;
      if (stickEl) {
        // Pull toward the centre of a sticky target.
        const r = stickEl.getBoundingClientRect();
        tx += (r.left + r.width / 2 - tx) * 0.4;
        ty += (r.top + r.height / 2 - ty) * 0.4;
      }
      pos.x += (tx - pos.x) * follow;
      pos.y += (ty - pos.y) * follow;
      root.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;
      if (Math.abs(tx - pos.x) + Math.abs(ty - pos.y) > 0.1) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const wake = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };

    const setActive = (el: HTMLElement | null) => {
      active = el;
      stickEl = el && el.hasAttribute("data-cursor-stick") ? el : null;
      // A bare `data-cursor` in JSX renders as "true": treat it as "bubble without a label".
      const raw = el?.getAttribute("data-cursor") ?? "";
      const text = raw === "true" ? "" : raw;
      if (text) label.textContent = text;
      label.style.opacity = text ? "1" : "0";
      disc.style.backgroundColor = el?.getAttribute("data-cursor-color") || color;
      applyScale();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        root.style.opacity = "0";
        return;
      }
      target.x = e.clientX;
      target.y = e.clientY;
      if (!seen) {
        seen = true;
        pos.x = target.x;
        pos.y = target.y;
      }
      wake();
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const t = e.target as Element | null;
      const hideHere = t?.closest?.(`[data-cursor-hide], ${TEXT_FIELDS}`);
      root.style.opacity = hideHere ? "0" : "1";
      const el = (t?.closest?.("[data-cursor]") as HTMLElement | null) ?? null;
      if (el !== active) setActive(el);
    };
    const onLeaveWindow = () => {
      root.style.opacity = "0";
      setActive(null);
    };
    const onDown = () => {
      pressed = true;
      applyScale();
    };
    const onUp = () => {
      pressed = false;
      applyScale();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeaveWindow);
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("blur", onLeaveWindow);
    setActive(null);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", onLeaveWindow);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("blur", onLeaveWindow);
      style.remove();
    };
  }, [enabled, color, size, bubbleSize, smoothing, hideNativeCursor]);

  if (!enabled) return null;
  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        zIndex,
        pointerEvents: "none",
        opacity: 0,
        transition: "opacity 0.2s",
        mixBlendMode: blendMode,
        willChange: "transform",
      }}
    >
      <div
        ref={discRef}
        style={{
          position: "absolute",
          left: -bubbleSize / 2,
          top: -bubbleSize / 2,
          width: bubbleSize,
          height: bubbleSize,
          borderRadius: "50%",
          backgroundColor: color,
          transform: `scale(${size / bubbleSize})`,
          display: "grid",
          placeItems: "center",
        }}
      >
        <span
          ref={labelRef}
          className={className}
          style={{ color: textColor, fontSize: 14, fontWeight: 600, opacity: 0, whiteSpace: "nowrap", lineHeight: 1 }}
        />
      </div>
    </div>
  );
}
