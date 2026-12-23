"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

type RotatingWordsProps = {
  /** Words the changing slot cycles through. */
  words: string[];
  /** Text before the changing word. */
  before?: string;
  /** Text after the changing word. */
  after?: string;
  className?: string;
  /** Extra class for the changing word (e.g. a highlight color). */
  wordClassName?: string;
  /** Milliseconds each word stays on screen. */
  interval?: number;
  /** Seconds for the slide between words. */
  duration?: number;
  /** Smoothly resize the slot to fit each word (keeps the sentence tight). */
  animateWidth?: boolean;
};

// useLayoutEffect warns during server rendering; fall back to useEffect there.
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

export default function RotatingWords({
  words,
  before = "",
  after = "",
  className = "",
  wordClassName = "",
  interval = 2200,
  duration = 0.5,
  animateWidth = true,
}: RotatingWordsProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [state, setState] = useState({ current: 0, previous: -1 });
  const [width, setWidth] = useState<number | null>(null);
  const count = words.length;

  useEffect(() => {
    const root = rootRef.current;
    if (!root || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let timer: ReturnType<typeof setInterval> | undefined;
    const startTimer = () => {
      if (timer !== undefined) return;
      timer = setInterval(() => {
        setState((s) => ({ current: (s.current + 1) % count, previous: s.current }));
      }, interval);
    };
    const stopTimer = () => {
      clearInterval(timer);
      timer = undefined;
    };

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) startTimer();
      else stopTimer();
    });
    io.observe(root);

    return () => {
      stopTimer();
      io.disconnect();
    };
  }, [count, interval]);

  // Measure the active word so the slot can shrink/grow to fit it.
  useIsoLayoutEffect(() => {
    if (!animateWidth) return;
    const el = wordRefs.current[state.current];
    if (el) setWidth(el.offsetWidth);
  }, [state.current, animateWidth, words.join("|")]);

  useEffect(() => {
    if (!animateWidth) return;
    const onResize = () => {
      const el = wordRefs.current[state.current];
      if (el) setWidth(el.offsetWidth);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [state.current, animateWidth]);

  if (count === 0) return null;

  const ease = "cubic-bezier(0.65, 0, 0.35, 1)";
  const label = [before, words.join(", "), after].filter(Boolean).join(" ");

  const wordStyle = (i: number): CSSProperties => {
    const base: CSSProperties = { gridArea: "1 / 1", justifySelf: "start", whiteSpace: "nowrap" };
    if (i === state.current) {
      return { ...base, transform: "translateY(0)", opacity: 1, transition: `transform ${duration}s ${ease}, opacity ${duration}s ${ease}` };
    }
    if (i === state.previous) {
      return { ...base, transform: "translateY(-100%)", opacity: 0, transition: `transform ${duration}s ${ease}, opacity ${duration}s ${ease}` };
    }
    // Waiting words sit just below the slot, without animating there.
    return { ...base, transform: "translateY(100%)", opacity: 0, transition: "none" };
  };

  return (
    <span ref={rootRef} className={className} aria-label={label} role="text">
      {before ? <span aria-hidden="true">{before} </span> : null}
      <span
        aria-hidden="true"
        className={wordClassName}
        style={{
          display: "inline-grid",
          verticalAlign: "top",
          // clip-path (unlike overflow) keeps the baseline aligned with the sentence.
          clipPath: "inset(0 -0.1em)",
          width: animateWidth && width !== null ? width : undefined,
          transition: animateWidth ? `width ${duration}s ${ease}` : undefined,
        }}
      >
        {words.map((w, i) => (
          <span
            key={i}
            ref={(el) => {
              wordRefs.current[i] = el;
            }}
            style={wordStyle(i)}
          >
            {w}
          </span>
        ))}
      </span>
      {after ? <span aria-hidden="true"> {after}</span> : null}
    </span>
  );
}
