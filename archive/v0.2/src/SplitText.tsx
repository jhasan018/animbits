"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type SplitTextProps = {
  text: string;
  className?: string;
  /** Animate each letter or each word. */
  splitBy?: "letters" | "words";
  /** Delay between pieces, in seconds. */
  stagger?: number;
  /** Length of each piece's animation, in seconds. */
  duration?: number;
  /** How far (px) pieces travel. Positive = rise up from below, negative = drop from above. */
  distance?: number;
  /** CSS easing for each piece. */
  easing?: string;
  /** 0–1, how much of the text must be visible before it starts. */
  threshold?: number;
  /** Play only the first time it scrolls into view. */
  once?: boolean;
};

export default function SplitText({
  text,
  className = "",
  splitBy = "letters",
  stagger = 0.03,
  duration = 0.6,
  distance = 24,
  easing = "cubic-bezier(0.22, 1, 0.36, 1)",
  threshold = 0.2,
  once = true,
}: SplitTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const [instant, setInstant] = useState(false);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    // Reduced motion: show the finished text right away.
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

  const pieceStyle = (i: number): CSSProperties => ({
    display: "inline-block",
    opacity: shown ? 1 : 0,
    transform: shown ? "none" : `translateY(${distance}px)`,
    transition: instant
      ? "none"
      : `opacity ${duration}s ${easing} ${i * stagger}s, transform ${duration}s ${easing} ${i * stagger}s`,
    willChange: shown ? undefined : "opacity, transform",
  });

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
