"use client";

import { createElement, useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

type RevealEffect = "fade-up" | "fade" | "scale" | "slide-left" | "slide-right" | "blur";

type RevealProps = {
  children: ReactNode;
  as?: ElementType;
  /** How things arrive. */
  effect?: RevealEffect;
  /** Animate each direct child one after another, this many ms apart. 0 = the whole block at once. */
  stagger?: number;
  /** ms. */
  duration?: number;
  /** ms before starting. */
  delay?: number;
  /** Distance for the slide effects, in px. */
  distance?: number;
  /** How much must be visible before it plays (0–1). */
  threshold?: number;
  /** Play again each time it scrolls back into view from below. */
  repeat?: boolean;
  className?: string;
  style?: CSSProperties;
};

const CSS = `[data-ab-rv]:not([data-stagger]),[data-ab-rv][data-stagger]>*{opacity:0;transition:opacity var(--ab-rv-d) cubic-bezier(.22,1,.36,1) calc(var(--ab-rv-delay) + var(--i,0) * var(--ab-rv-s)),transform var(--ab-rv-d) cubic-bezier(.22,1,.36,1) calc(var(--ab-rv-delay) + var(--i,0) * var(--ab-rv-s)),filter var(--ab-rv-d) cubic-bezier(.22,1,.36,1) calc(var(--ab-rv-delay) + var(--i,0) * var(--ab-rv-s))}
[data-ab-rv][data-fx=fade-up]:not([data-stagger]),[data-ab-rv][data-fx=fade-up][data-stagger]>*{transform:translateY(var(--ab-rv-dist))}
[data-ab-rv][data-fx=scale]:not([data-stagger]),[data-ab-rv][data-fx=scale][data-stagger]>*{transform:scale(.92)}
[data-ab-rv][data-fx=slide-left]:not([data-stagger]),[data-ab-rv][data-fx=slide-left][data-stagger]>*{transform:translateX(var(--ab-rv-dist))}
[data-ab-rv][data-fx=slide-right]:not([data-stagger]),[data-ab-rv][data-fx=slide-right][data-stagger]>*{transform:translateX(calc(var(--ab-rv-dist) * -1))}
[data-ab-rv][data-fx=blur]:not([data-stagger]),[data-ab-rv][data-fx=blur][data-stagger]>*{filter:blur(12px);transform:scale(1.04)}
[data-ab-rv][data-in]:not([data-stagger]),[data-ab-rv][data-in][data-stagger]>*{opacity:1;transform:none;filter:none}
@media (scripting:none){[data-ab-rv]:not([data-stagger]),[data-ab-rv][data-stagger]>*{opacity:1!important;transform:none!important;filter:none!important}}
@media (prefers-reduced-motion:reduce){[data-ab-rv]:not([data-stagger]),[data-ab-rv][data-stagger]>*{transform:none!important;filter:none!important}}`;

/**
 * Elements that fade and slide into place as they scroll into view. Pass `stagger` to bring
 * the direct children in one after another (cards in a grid, items in a list).
 * Without JavaScript everything simply shows; with reduced motion things fade without moving.
 */
export default function Reveal({
  children,
  as = "div",
  effect = "fade-up",
  stagger = 0,
  duration = 900,
  delay = 0,
  distance = 40,
  threshold = 0.15,
  repeat = false,
  className = "",
  style,
}: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (stagger) Array.from(el.children).forEach((c, i) => (c as HTMLElement).style?.setProperty("--i", String(i)));
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.in = "";
          if (!repeat) io.disconnect();
        } else if (repeat && e.boundingClientRect.top > 0) delete el.dataset.in;
      },
      { threshold, rootMargin: "0px 0px -5% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [stagger, threshold, repeat]);

  return createElement(
    as,
    {
      ref,
      className,
      "data-ab-rv": "",
      "data-fx": effect,
      "data-stagger": stagger ? "" : undefined,
      style: {
        ["--ab-rv-d" as string]: `${duration}ms`,
        ["--ab-rv-delay" as string]: `${delay}ms`,
        ["--ab-rv-s" as string]: `${stagger}ms`,
        ["--ab-rv-dist" as string]: `${distance}px`,
        ...style,
      },
    },
    <style href="animbits-reveal" precedence="animbits">{CSS}</style>,
    children,
  );
}
