"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type Testimonial = {
  quote: string;
  name: string;
  /** e.g. "Founder, Nodi Coffee". */
  role?: string;
  avatar?: string;
  /** A logo or extra element under the name. */
  extra?: ReactNode;
};

type TestimonialSliderProps = {
  items: Testimonial[];
  /** ms each quote stays before the next. 0 turns autoplay off. */
  interval?: number;
  className?: string;
  style?: CSSProperties;
  /** Class for the quote text (font, size). */
  quoteClassName?: string;
  /** Color of the progress bars and active marks. */
  accent?: string;
  /** Labels, e.g. in Bangla. */
  labels?: { next?: string; prev?: string; pause?: string; play?: string; of?: string };
  /** Accessible name. */
  label?: string;
};

/**
 * Client quotes, one at a time: the words of each quote rise in, the photo crossfades, and a bar shows
 * how long until the next. Swipe, drag or use the arrows to move; autoplay pauses on hover, on focus,
 * off-screen and in background tabs, and has a pause button. Bangla words stay whole.
 */
export default function TestimonialSlider({
  items,
  interval = 6000,
  className = "",
  style,
  quoteClassName = "",
  accent = "currentColor",
  labels = {},
  label = "What clients say",
}: TestimonialSliderProps) {
  const L = { next: "Next quote", prev: "Previous quote", pause: "Pause", play: "Play", of: "of", ...labels };
  const n = items.length;
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [playing, setPlaying] = useState(interval > 0);
  const [hold, setHold] = useState(false); // hover / focus / off-screen
  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const reduced = useRef(false);

  const go = useCallback(
    (d: 1 | -1) => {
      setDir(d);
      setI((x) => (x + d + n) % n);
      elapsed.current = 0;
    },
    [n],
  );

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced.current && interval > 0) setPlaying(false);
  }, [interval]);

  // Autoplay with a progress bar; time already spent is kept across pauses.
  useEffect(() => {
    if (!playing || hold || interval <= 0 || n < 2) return;
    let raf = 0, last = performance.now();
    const tick = (now: number) => {
      if (!document.hidden) elapsed.current += now - last;
      last = now;
      const p = Math.min(1, elapsed.current / interval);
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
      if (p >= 1) go(1);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, hold, interval, n, i, go]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setHold((h) => (e.isIntersecting ? h && el.matches(":hover,:focus-within") : true)));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Swipe / drag.
  const drag = useRef<{ x: number; pid: number } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("button,a")) return;
    drag.current = { x: e.clientX, pid: e.pointerId };
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.pid !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  const it = items[i];
  // Split on spaces only, so punctuation stays on its word and Bangla words stay whole.
  const words = it.quote.split(/(\s+)/).filter(Boolean);

  return (
    <div
      ref={rootRef}
      className={className}
      data-ab-ts=""
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHold(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
      }}
      onPointerDown={onDown}
      onPointerUp={onUp}
      style={{ position: "relative", touchAction: "pan-y", userSelect: "none", ["--ab-ts-accent" as string]: accent, ...style }}
    >
      <style href="animbits-testimonial-slider" precedence="animbits">
        {`[data-ab-ts] .ab-ts-quote{margin:0;font-size:clamp(22px,3.2vw,40px);line-height:1.3;font-weight:600;min-height:4em}
[data-ab-ts] .ab-ts-w{display:inline-block;clip-path:inset(-.3em -.1em -.25em -.1em)}
[data-ab-ts] .ab-ts-w>span{display:inline-block;animation:ab-ts-in .7s cubic-bezier(.22,1,.36,1) both;animation-delay:calc(var(--i) * 22ms)}
@keyframes ab-ts-in{from{transform:translateY(110%) rotate(calc(var(--dir) * 4deg))}}
[data-ab-ts] .ab-ts-who{display:flex;align-items:center;gap:14px;margin-top:28px;animation:ab-ts-fade .6s ease .25s both}
@keyframes ab-ts-fade{from{opacity:0;transform:translateY(8px)}}
[data-ab-ts] .ab-ts-who img{width:52px;height:52px;border-radius:50%;object-fit:cover}
[data-ab-ts] .ab-ts-who b{display:block;font-size:16px}
[data-ab-ts] .ab-ts-who span{display:block;font-size:14px;opacity:.65}
[data-ab-ts] .ab-ts-bars{display:flex;gap:6px;margin-top:32px}
[data-ab-ts] .ab-ts-bar{flex:1;height:3px;border:0;padding:0;border-radius:3px;background:rgba(127,127,127,.3);overflow:hidden;cursor:pointer;position:relative}
[data-ab-ts] .ab-ts-bar::before{content:"";position:absolute;inset:-10px 0}
[data-ab-ts] .ab-ts-bar[data-done] span{transform:scaleX(1)}
[data-ab-ts] .ab-ts-bar span{display:block;height:100%;background:var(--ab-ts-accent);transform:scaleX(0);transform-origin:0 50%}
[data-ab-ts] .ab-ts-ctrl{display:flex;gap:8px;margin-top:18px;align-items:center}
[data-ab-ts] .ab-ts-ctrl button{width:40px;height:40px;border-radius:50%;border:1px solid rgba(127,127,127,.45);background:none;color:inherit;display:grid;place-items:center;cursor:pointer}
[data-ab-ts] .ab-ts-ctrl button:hover{border-color:currentColor}
[data-ab-ts] .ab-ts-count{margin-left:auto;font-size:14px;opacity:.65}
@media (prefers-reduced-motion:reduce){[data-ab-ts] .ab-ts-w>span,[data-ab-ts] .ab-ts-who{animation:none}}`}
      </style>
      <div key={i} role="group" aria-roledescription="slide" aria-label={`${i + 1} ${L.of} ${n}`} style={{ ["--dir" as string]: dir }}>
        <blockquote className={`ab-ts-quote ${quoteClassName}`}>
          <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{it.quote}</span>
          <span aria-hidden="true">
            {words.map((w, k) =>
              /^\s+$/.test(w) ? (
                " "
              ) : (
                <span className="ab-ts-w" key={k}>
                  <span style={{ ["--i" as string]: k }}>{w}</span>
                </span>
              ),
            )}
          </span>
        </blockquote>
        <div className="ab-ts-who">
          {it.avatar ? <img src={it.avatar} alt="" /> : null}
          <div>
            <b>{it.name}</b>
            {it.role ? <span>{it.role}</span> : null}
            {it.extra}
          </div>
        </div>
      </div>
      {n > 1 ? (
        <>
          <div className="ab-ts-bars">
            {items.map((_, k) => (
              <button
                key={k}
                type="button"
                className="ab-ts-bar"
                aria-label={`${k + 1} ${L.of} ${n}`}
                aria-current={k === i ? "true" : undefined}
                data-done={k < i ? "" : undefined}
                onClick={() => {
                  setDir(k > i ? 1 : -1);
                  setI(k);
                  elapsed.current = 0;
                }}
              >
                <span ref={k === i ? barRef : undefined} style={k === i ? { transform: interval > 0 && playing ? undefined : "scaleX(0)" } : undefined} />
              </button>
            ))}
          </div>
          <div className="ab-ts-ctrl">
            <button type="button" aria-label={L.prev} onClick={() => go(-1)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
            </button>
            <button type="button" aria-label={L.next} onClick={() => go(1)}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </button>
            {interval > 0 ? (
              <button type="button" aria-label={playing ? L.pause : L.play} onClick={() => setPlaying((p) => !p)}>
                {playing ? (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
                ) : (
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M7 5l12 7-12 7z" /></svg>
                )}
              </button>
            ) : null}
            <span className="ab-ts-count" aria-hidden="true">{i + 1} / {n}</span>
          </div>
        </>
      ) : null}
    </div>
  );
}
