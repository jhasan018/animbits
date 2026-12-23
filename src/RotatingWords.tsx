"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";

type RotatingWordsProps = {
  /** The words to cycle through. */
  words: string[];
  /** ms each word stays. */
  interval?: number;
  /** How words change: slide up through a mask, or flip over. */
  effect?: "slide" | "flip";
  className?: string;
  style?: CSSProperties;
  /** Text read by screen readers instead of the moving word, e.g. "brands, websites and apps". Defaults to the words joined with commas. */
  srText?: string;
};

/**
 * One word in a sentence that keeps changing ("We build brands / websites / apps"). The line resizes
 * smoothly to fit each word. Pauses off-screen and in background tabs; with reduced motion it fades.
 * Put it inline inside your heading.
 */
export default function RotatingWords({ words, interval = 2200, effect = "slide", className = "", style, srText }: RotatingWordsProps) {
  const [i, setI] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const boxRef = useRef<HTMLSpanElement>(null);
  const sizerRef = useRef<HTMLSpanElement>(null);
  const n = words.length;
  const iRef = useRef(0);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || n < 2) return;
    let tm: ReturnType<typeof setTimeout> | undefined;
    let visible = true;
    const schedule = () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        if (visible && !document.hidden) {
          const from = iRef.current;
          iRef.current = (from + 1) % n;
          setPrev(from);
          setI(iRef.current);
        }
        schedule();
      }, interval);
    };
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(box);
    schedule();
    return () => {
      clearTimeout(tm);
      io.disconnect();
    };
  }, [n, interval]);

  // Grow or shrink to the width of the new word.
  useLayoutEffect(() => {
    const box = boxRef.current, sizer = sizerRef.current;
    if (!box || !sizer) return;
    sizer.textContent = words[i];
    box.style.width = `${sizer.offsetWidth}px`;
  }, [i, words]);

  return (
    <span className={className} data-ab-rw="" data-fx={effect} style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap", verticalAlign: "bottom", ...style }}>
      <style href="animbits-rotating-words" precedence="animbits">
        {`[data-ab-rw] .ab-rw-box{position:relative;display:inline-block;height:1.2em;line-height:1.2em;vertical-align:bottom;clip-path:inset(-.25em -.15em -.2em -.15em);transition:width .55s cubic-bezier(.65,0,.35,1)}
[data-ab-rw] .ab-rw-w{display:inline-block;white-space:nowrap}
[data-ab-rw] .ab-rw-out{position:absolute;left:0;top:0}
[data-ab-rw][data-fx=slide] .ab-rw-in{animation:ab-rw-in .6s cubic-bezier(.22,1,.36,1) both}
[data-ab-rw][data-fx=slide] .ab-rw-out{animation:ab-rw-out .45s cubic-bezier(.55,0,.75,0) both}
@keyframes ab-rw-in{from{transform:translateY(105%)}}
@keyframes ab-rw-out{to{transform:translateY(-105%)}}
[data-ab-rw][data-fx=flip] .ab-rw-box{perspective:600px;clip-path:none}
[data-ab-rw][data-fx=flip] .ab-rw-in{animation:ab-rw-fin .6s cubic-bezier(.22,1,.36,1) both;transform-origin:50% 50% -.5em;backface-visibility:hidden}
[data-ab-rw][data-fx=flip] .ab-rw-out{animation:ab-rw-fout .45s ease-in both;transform-origin:50% 50% -.5em;backface-visibility:hidden}
@keyframes ab-rw-fin{from{transform:rotateX(-90deg);opacity:0}}
@keyframes ab-rw-fout{to{transform:rotateX(90deg);opacity:0}}
[data-ab-rw] .ab-rw-sizer{position:absolute;visibility:hidden;white-space:nowrap;left:0;top:0}
[data-ab-rw] .ab-rw-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){[data-ab-rw] .ab-rw-box{transition:none}[data-ab-rw] .ab-rw-in{animation:ab-rw-fade .4s ease both!important;transform:none}[data-ab-rw] .ab-rw-out{animation:none!important;opacity:0}@keyframes ab-rw-fade{from{opacity:0}}}`}
      </style>
      <span className="ab-rw-sr">{srText ?? words.join(", ")}</span>
      <span ref={boxRef} className="ab-rw-box" aria-hidden="true">
        <span ref={sizerRef} className="ab-rw-sizer" />
        {prev != null && prev !== i ? (
          <span key={`o${prev}-${i}`} className="ab-rw-w ab-rw-out" onAnimationEnd={() => setPrev(null)}>
            {words[prev]}
          </span>
        ) : null}
        <span key={`i${i}`} className={`ab-rw-w ${prev != null ? "ab-rw-in" : ""}`}>
          {words[i]}
        </span>
      </span>
    </span>
  );
}
