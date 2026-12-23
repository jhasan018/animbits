"use client";

import { useEffect, useRef } from "react";

type ScrambleTextProps = {
  text: string;
  className?: string;
  /** When to decrypt: on scrolling into view, on hover, or both. */
  trigger?: "view" | "hover" | "both";
  /** Total seconds until every character has settled. */
  duration?: number;
  /** Milliseconds between random-character swaps (lower = busier). */
  speed?: number;
  /** Characters to pick random glyphs from. */
  characters?: string;
  /** Order characters settle in. */
  revealOrder?: "start" | "end" | "random";
  /** Decrypt only the first time it scrolls into view. */
  once?: boolean;
};

const DEFAULT_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!<>-_\\/[]{}=+*^?#";

export default function ScrambleText({
  text,
  className = "",
  trigger = "view",
  duration = 1.2,
  speed = 40,
  characters = DEFAULT_CHARS,
  revealOrder = "start",
  once = true,
}: ScrambleTextProps) {
  const outRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const out = outRef.current;
    if (!out) return;
    const chars = Array.from(text);
    out.textContent = text;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pool = Array.from(characters.length ? characters : DEFAULT_CHARS);
    const n = chars.length;
    let raf = 0;
    let running = false;

    const run = () => {
      cancelAnimationFrame(raf);
      // Each character gets a moment (0–1 of the duration) when it locks in.
      const order = chars.map((_, i) => i);
      if (revealOrder === "end") order.reverse();
      if (revealOrder === "random") {
        for (let i = n - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
      }
      const settleAt = new Array<number>(n);
      order.forEach((charIndex, rank) => {
        settleAt[charIndex] = ((rank + 1) / Math.max(1, n)) * duration * 1000;
      });
      const shown = chars.map((c) => (c.trim() ? pool[(Math.random() * pool.length) | 0] : c));

      const start = performance.now();
      let lastSwap = -Infinity;
      running = true;
      const tick = (now: number) => {
        const t = now - start;
        const swap = now - lastSwap >= speed;
        if (swap) lastSwap = now;
        let done = true;
        for (let i = 0; i < n; i++) {
          if (t >= settleAt[i] || !chars[i].trim()) {
            shown[i] = chars[i];
          } else {
            done = false;
            if (swap) shown[i] = pool[(Math.random() * pool.length) | 0];
          }
        }
        out.textContent = shown.join("");
        if (done) {
          running = false;
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    let io: IntersectionObserver | null = null;
    if (trigger === "view" || trigger === "both") {
      io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            run();
            if (once) io?.disconnect();
          }
        },
        { threshold: 0.3 },
      );
      io.observe(out);
    }

    const onEnter = () => {
      if (!running) run();
    };
    if (trigger === "hover" || trigger === "both") {
      out.addEventListener("pointerenter", onEnter);
    }

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      out.removeEventListener("pointerenter", onEnter);
      out.textContent = text;
    };
  }, [text, trigger, duration, speed, characters, revealOrder, once]);

  return (
    <span className={className} aria-label={text} role="text" style={{ display: "inline-block" }}>
      <span ref={outRef} aria-hidden="true" style={{ whiteSpace: "pre-wrap" }}>
        {text}
      </span>
    </span>
  );
}
