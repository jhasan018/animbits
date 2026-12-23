"use client";

import { createElement, useEffect, useRef, type CSSProperties, type ElementType } from "react";
import { splitGraphemes } from "./lib/segment";

type SplitRevealProps = {
  /** The text. Use plain text; it's split into lines, words or letters. */
  children: string;
  as?: ElementType;
  /** What rises together: each line, each word, or each letter. */
  by?: "line" | "word" | "char";
  /** Delay between pieces, in ms. Defaults: 110 for lines, 40 for words, 18 for letters. */
  stagger?: number;
  /** Time each piece takes to rise, in ms. */
  duration?: number;
  /** Wait before starting, in ms. */
  delay?: number;
  /** When to play: on scroll into view, or straight away. */
  trigger?: "inView" | "mount";
  /** How much of the element must be visible before it plays (0–1). */
  threshold?: number;
  /** Play again each time it scrolls back into view. */
  repeat?: boolean;
  /** Turn each piece a little as it rises, in degrees. */
  rotate?: number;
  className?: string;
  style?: CSSProperties;
};

const CSS = `[data-ab-split] .ab-sp-m{display:inline-block;vertical-align:top;clip-path:inset(-1em -.3em -.2em -.3em)}
[data-ab-split] .ab-sp-i{display:inline-block;transform:translateY(115%) rotate(var(--ab-sp-r,0deg));transform-origin:0 100%;transition:transform var(--ab-sp-d,900ms) cubic-bezier(.22,1,.36,1) calc(var(--ab-sp-delay,0ms) + var(--i,0) * var(--ab-sp-s,40ms))}
[data-ab-split][data-in] .ab-sp-i{transform:none}
@media (scripting:none){[data-ab-split] .ab-sp-i{transform:none}}
@media (prefers-reduced-motion:reduce){[data-ab-split] .ab-sp-m{clip-path:none}[data-ab-split] .ab-sp-i{transform:none;opacity:0;transition:opacity .6s ease calc(var(--ab-sp-delay,0ms))}[data-ab-split][data-in] .ab-sp-i{opacity:1}}`;

/**
 * A heading or paragraph that rises into view line by line (or word by word, or letter by letter)
 * from behind a mask. Letters are split by grapheme, so Bangla conjuncts and vowel signs stay whole,
 * and the line split is measured in the browser, so it follows the real wrapping at every width.
 */
export default function SplitReveal({
  children,
  as = "div",
  by = "line",
  stagger,
  duration = 900,
  delay = 0,
  trigger = "inView",
  threshold = 0.3,
  repeat = false,
  rotate = 0,
  className = "",
  style,
}: SplitRevealProps) {
  const rootRef = useRef<HTMLElement>(null);
  const text = String(children ?? "");
  const step = stagger ?? (by === "line" ? 110 : by === "word" ? 40 : 18);

  // Words, each in its own mask. In "char" mode the letters inside are separate pieces.
  let n = 0;
  const words = text.split(/(\s+)/).map((w, wi) => {
    if (!w) return null;
    if (/^\s+$/.test(w)) return " ";
    if (by === "char") {
      return (
        <span className="ab-sp-m" key={wi}>
          {splitGraphemes(w).map((g, gi) => (
            <span className="ab-sp-i" key={gi} style={{ ["--i" as string]: n++ }}>
              {g}
            </span>
          ))}
        </span>
      );
    }
    return (
      <span className="ab-sp-m" key={wi}>
        <span className="ab-sp-i" style={{ ["--i" as string]: by === "word" ? n++ : 0 }}>
          {w}
        </span>
      </span>
    );
  });

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    // In "line" mode, every word on the same line gets the same delay, so the line rises as one.
    const lineUp = () => {
      if (by !== "line") return;
      let line = -1;
      let lastTop = -Infinity;
      root.querySelectorAll<HTMLElement>(".ab-sp-m").forEach((m) => {
        const top = m.offsetTop;
        if (top > lastTop + 2) {
          line++;
          lastTop = top;
        }
        (m.firstElementChild as HTMLElement).style.setProperty("--i", String(line));
      });
    };
    lineUp();
    document.fonts?.ready.then(lineUp);
    const ro = new ResizeObserver(lineUp);
    ro.observe(root);

    const show = () => (root.dataset.in = "");
    let io: IntersectionObserver | null = null;
    if (trigger === "mount") requestAnimationFrame(() => requestAnimationFrame(show));
    else {
      io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting) {
            show();
            if (!repeat) io?.disconnect();
          } else if (repeat && e.boundingClientRect.top > 0) delete root.dataset.in;
        },
        { threshold },
      );
      io.observe(root);
    }
    return () => {
      ro.disconnect();
      io?.disconnect();
    };
  }, [text, by, trigger, threshold, repeat]);

  return createElement(
    as,
    {
      ref: rootRef,
      className,
      "data-ab-split": "",
      style: {
        ["--ab-sp-s" as string]: `${step}ms`,
        ["--ab-sp-d" as string]: `${duration}ms`,
        ["--ab-sp-delay" as string]: `${delay}ms`,
        ...(rotate ? { ["--ab-sp-r" as string]: `${rotate}deg` } : null),
        ...style,
      },
    },
    <style href="animbits-split-reveal" precedence="animbits">{CSS}</style>,
    <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{text}</span>,
    <span aria-hidden="true">{words}</span>,
  );
}
