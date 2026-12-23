"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type BlurTextProps = {
  text: string;
  className?: string;
  /** Sharpen word by word or letter by letter. */
  splitBy?: "words" | "letters";
  /** Starting blur, in px. */
  blur?: number;
  /** Delay between pieces, in seconds. */
  stagger?: number;
  /** Length of each piece's animation, in seconds. */
  duration?: number;
  /** Small vertical drift (px) while sharpening. 0 = none. */
  distance?: number;
  /** 0–1, how much of the text must be visible before it starts. */
  threshold?: number;
  /** Play only the first time it scrolls into view. */
  once?: boolean;
};

export default function BlurText({
  text,
  className = "",
  splitBy = "words",
  blur = 12,
  stagger = 0.12,
  duration = 0.8,
  distance = 8,
  threshold = 0.2,
  once = true,
}: BlurTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const [instant, setInstant] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setInstant(true);
      setShown(true);
      return;
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          if (once) io.disconnect();
        } else if (!once) {
          setShown(false);
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, once]);

  const words = text.split(" ");
  let index = 0;
  const ease = "cubic-bezier(0.25, 1, 0.5, 1)";

  const pieceStyle = (i: number): CSSProperties => {
    const d = `${i * stagger}s`;
    return {
      display: "inline-block",
      opacity: shown ? 1 : 0,
      filter: shown ? "none" : `blur(${blur}px)`,
      transform: shown ? "none" : `translateY(${distance}px)`,
      transition: instant
        ? "none"
        : `opacity ${duration}s ${ease} ${d}, filter ${duration}s ${ease} ${d}, transform ${duration}s ${ease} ${d}`,
      willChange: shown ? undefined : "filter, opacity, transform",
    };
  };

  return (
    <span ref={rootRef} className={className} aria-label={text} role="text" style={{ display: "inline-block" }}>
      {words.map((word, w) => (
        <span key={w} aria-hidden="true">
          {splitBy === "words" ? (
            <span style={pieceStyle(index++)}>{word}</span>
          ) : (
            <span style={{ display: "inline-block", whiteSpace: "nowrap" }}>
              {Array.from(word).map((ch, c) => (
                <span key={c} style={pieceStyle(index++)}>
                  {ch}
                </span>
              ))}
            </span>
          )}
          {w < words.length - 1 ? " " : null}
        </span>
      ))}
    </span>
  );
}
