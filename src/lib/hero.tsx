"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type HeroSlide = {
  /** Image URL (shown with object-fit: cover). */
  image: string;
  /** Describes the image for screen readers. */
  alt?: string;
  /** Big heading, e.g. the project's name. */
  title: ReactNode;
  /** A line under the title, e.g. the location. */
  text?: ReactNode;
  /** Small facts, e.g. ["3–5 bed homes", "From ৳2.4Cr"]. */
  meta?: string[];
  /** Call to action. */
  cta?: { label: string; href: string };
  /** Short name used for the dots and the "next" card. Defaults to the title when it's a string. */
  label?: string;
};

export type HeroSliderProps = {
  slides: HeroSlide[];
  /** Move to the next slide by itself. A number is read as the interval in ms (0 turns it off). */
  autoplay?: boolean | number;
  /** How long each slide stays, in ms, when autoplay is on. */
  interval?: number;
  /** How long the transition takes, in ms. Each slider has its own default. */
  duration?: number;
  /** Hold autoplay while the pointer is over the hero. */
  pauseOnHover?: boolean;
  /** Slow zoom on the image while a slide is showing. */
  kenBurns?: boolean;
  /** How far that zoom goes, e.g. 0.06 for 6%. */
  zoom?: number;
  /** The slide to start on. */
  startIndex?: number;
  /** Progress bars (also the slide buttons). */
  showProgress?: boolean;
  /** Play / pause button (shown only with autoplay). If you hide it, autoplay still pauses on hover and focus. */
  showPause?: boolean;
  /** Previous and next buttons. */
  showArrows?: boolean;
  /** The "01 / 06" counter. */
  showCounter?: boolean;
  /** Height of the hero. Any CSS length. */
  height?: string;
  /** Show the card with the next slide's picture. */
  nextCard?: boolean;
  /** Darken the bottom of the image so the text stays readable. 0–1. */
  shade?: number;
  /** Accent colour for progress bars and buttons. */
  accent?: string;
  /** Accessible name. */
  label?: string;
  onChange?: (index: number) => void;
  className?: string;
  style?: CSSProperties;
  labels?: { prev?: string; next?: string; pause?: string; play?: string; nextUp?: string; slide?: (i: number, n: number) => string };
};

export type FxCtx = {
  stage: HTMLElement;
  from: HTMLElement;
  to: HTMLElement;
  fromImg: HTMLImageElement;
  toImg: HTMLImageElement;
  /** 1 = forward, -1 = back. */
  dir: 1 | -1;
  duration: number;
  /** Where the change started (pointer or button), 0..1 in the stage. */
  origin: { x: number; y: number };
  /** Current zoom of the old slide (from the slow zoom), for effects that cut it into pieces. */
  fromScale: number;
  /** Add an animation so it can be cut short. */
  track: (a: Animation) => Animation;
  /** Add an element that should be removed when the transition ends. */
  temp: <T extends HTMLElement>(el: T) => T;
};

export type Effect = {
  name: string;
  /** Default duration in ms. */
  duration: number;
  /** Extra CSS for this effect (scoped under [data-ab-hero]). */
  css?: string;
  /** Run the transition; resolve when done. `to` starts visible above `from`. */
  run: (c: FxCtx) => Promise<unknown>;
};

export const EASE = "cubic-bezier(.77,0,.18,1)";
export const EASE_OUT = "cubic-bezier(.22,1,.36,1)";

/** A copy of the slide image, positioned to match the stage exactly (for strips, tiles and panels). */
export function piece(src: HTMLImageElement, stageW: number, stageH: number, x: number, y: number, w: number, h: number, scale = 1) {
  const box = document.createElement("div");
  Object.assign(box.style, { position: "absolute", left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px`, overflow: "hidden" });
  const img = document.createElement("img");
  img.src = src.currentSrc || src.src;
  img.alt = "";
  img.draggable = false;
  Object.assign(img.style, { position: "absolute", left: `${-x}px`, top: `${-y}px`, width: `${stageW}px`, height: `${stageH}px`, objectFit: "cover", maxWidth: "none", transformOrigin: "50% 50%", transform: scale !== 1 ? `scale(${scale})` : "" });
  box.appendChild(img);
  return box;
}

const all = (a: Animation[]) => Promise.all(a.map((x) => x.finished.catch(() => undefined)));
export { all as finished };

/** The shared hero engine: slides, captions, controls, autoplay, swipe. Each effect only does the change. */
export function HeroCore({
  slides,
  autoplay = true,
  interval = 6500,
  duration,
  pauseOnHover = true,
  kenBurns = true,
  zoom = 0.06,
  startIndex = 0,
  showProgress = true,
  showPause = true,
  showArrows = true,
  showCounter = true,
  height = "min(100svh, 920px)",
  nextCard = true,
  shade = 0.55,
  accent = "#ffffff",
  label = "Featured properties",
  onChange,
  className = "",
  style,
  labels = {},
  effect,
}: HeroSliderProps & { effect: Effect }) {
  const L = {
    prev: "Previous",
    next: "Next",
    pause: "Pause",
    play: "Play",
    nextUp: "Next",
    slide: (i: number, n: number) => `${i} of ${n}`,
    ...labels,
  };
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const n = slides.length;
  const start = Math.max(0, Math.min(n - 1, startIndex));
  const wait = typeof autoplay === "number" ? autoplay : interval;
  const auto = autoplay !== false && autoplay !== 0 && wait > 0;
  const [index, setIndex] = useState(start);
  const [playing, setPlaying] = useState(auto);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [busy, setBusy] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progRef = useRef<HTMLSpanElement[]>([]);
  const running = useRef<{ anims: Animation[]; temps: HTMLElement[]; done: () => void } | null>(null);
  const indexRef = useRef(start);
  indexRef.current = index;
  const origin = useRef({ x: 0.5, y: 0.5 });
  const dur = duration ?? effect.duration;
  const reduced = useRef(false);
  const cbRef = useRef(onChange);
  cbRef.current = onChange;

  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const slideEl = (i: number) => stageRef.current?.querySelectorAll<HTMLElement>(":scope > .ab-hero-slide")[i];

  // Slow zoom while a slide is showing. It runs on a wrapper around the image, so it never fights the
  // transition (which animates the image or the slide), and it starts from 1 only once the slide has arrived.
  const kbEl = (i: number) => slideEl(i)?.querySelector<HTMLElement>(":scope > .ab-hero-kb");
  const stopKB = (i: number) => kbEl(i)?.getAnimations().forEach((a) => a.cancel());
  const startKB = useCallback(
    (i: number) => {
      const w = kbEl(i);
      if (!w) return;
      w.getAnimations().forEach((a) => a.cancel());
      if (!kenBurns || reduced.current || !zoom) return;
      w.animate([{ transform: "scale(1)" }, { transform: `scale(${1 + zoom})` }], {
        duration: Math.max(4000, (auto ? wait : 9000) + dur),
        easing: "cubic-bezier(.33,0,.4,1)",
        fill: "forwards",
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kenBurns, zoom, auto, wait, dur],
  );
  const scaleOf = (el?: HTMLElement | null) => {
    if (!el) return 1;
    const t = getComputedStyle(el).transform;
    if (!t || t === "none") return 1;
    const m = t.match(/matrix\(([^,]+),\s*([^,]+)/);
    return m ? Math.hypot(parseFloat(m[1]), parseFloat(m[2])) : 1;
  };

  const finish = () => {
    const r = running.current;
    if (!r) return;
    running.current = null;
    r.anims.forEach((a) => {
      try {
        a.cancel();
      } catch {
        /* ignore */
      }
    });
    r.temps.forEach((t) => t.remove());
    r.done();
  };

  const go = useCallback(
    (target: number, dir?: 1 | -1, from?: { x: number; y: number }) => {
      const stage = stageRef.current;
      if (!stage || n < 2) return;
      finish(); // cut short a change that's still running
      const cur = indexRef.current;
      const to = ((target % n) + n) % n;
      if (to === cur) return;
      const d: 1 | -1 = dir ?? (to > cur ? 1 : -1);
      if (from) origin.current = from;
      const fromEl = slideEl(cur)!, toEl = slideEl(to)!;
      const fromImg = fromEl.querySelector("img")!, toImg = toEl.querySelector("img")!;
      indexRef.current = to;
      setIndex(to);
      cbRef.current?.(to);
      // Show both: the new slide on top of the old one.
      stage.querySelectorAll<HTMLElement>(":scope > .ab-hero-slide").forEach((el, i) => {
        el.dataset.state = i === to ? "in" : i === cur ? "out" : "idle";
      });
      // The old slide keeps its zoom; the new one starts at its natural size.
      const fromScale = scaleOf(kbEl(cur));
      stopKB(to);
      const anims: Animation[] = [], temps: HTMLElement[] = [];
      let resolved = false;
      const done = () => {
        if (resolved) return;
        resolved = true;
        fromEl.dataset.state = "idle";
        toEl.dataset.state = "on";
        [fromEl, toEl, fromImg].forEach((e) => (e.style.cssText = ""));
        toImg.style.cssText = "";
        stage.style.transform = "";
        stopKB(cur);
        startKB(to);
        setBusy(false);
      };
      running.current = { anims, temps, done };
      setBusy(true);
      if (reduced.current) {
        const a = toEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease" });
        anims.push(a);
        a.finished.then(() => running.current?.done === done && finish(), () => undefined);
        return;
      }
      const ctx: FxCtx = {
        stage,
        from: fromEl,
        to: toEl,
        fromImg,
        toImg,
        dir: d,
        duration: dur,
        origin: origin.current,
        fromScale,
        track: (a) => (anims.push(a), a),
        temp: (el) => (temps.push(el), el),
      };
      effect
        .run(ctx)
        .catch(() => undefined)
        .then(() => {
          if (running.current?.done === done) finish();
        });
    },
    [n, effect, dur, startKB],
  );

  // First slide
  useEffect(() => {
    const s = slideEl(start);
    if (s) s.dataset.state = "on";
    startKB(start);
    return () => finish();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pause when off-screen or the tab is hidden.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.25 });
    io.observe(root);
    const vis = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  // Autoplay with a progress bar on the active dot; it holds while paused, hovered, off-screen or mid-change.
  const busyRef = useRef(false);
  busyRef.current = busy;
  const hold = useRef({ playing, visible, hover, focused });
  hold.current = { playing, visible, hover, focused };
  useEffect(() => {
    if (!auto || n < 2) return;
    let raf = 0, last = performance.now(), t = 0;
    const bar = progRef.current[index];
    progRef.current.forEach((b, i) => b && i !== index && (b.style.transform = `scaleX(${i < index ? 1 : 0})`));
    if (bar) bar.style.transform = "scaleX(0)";
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(100, now - last);
      last = now;
      const h = hold.current;
      if (!h.playing || !h.visible || (pauseOnHover && h.hover) || h.focused || busyRef.current) return;
      t += dt;
      if (bar) bar.style.transform = `scaleX(${Math.min(1, t / wait)})`;
      if (t >= wait) {
        cancelAnimationFrame(raf);
        go(index + 1, 1, { x: 1, y: 0.5 });
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [auto, wait, pauseOnHover, n, index, go]);

  // Keyboard (when focus is inside) and swipe.
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const rel = (e: { clientX: number; clientY: number }) => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };

  const next = slides[(index + 1) % n];
  const labelOf = (s: HeroSlide, i: number) => s.label ?? (typeof s.title === "string" ? s.title : `Slide ${i + 1}`);
  const pad = (k: number) => String(k).padStart(2, "0");

  return (
    <div
      ref={rootRef}
      className={className}
      data-ab-hero={effect.name}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      style={{ ["--ab-hero-h" as string]: height, ["--ab-hero-accent" as string]: accent, ["--ab-hero-shade" as string]: shade, ...style }}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={(e) => (e.target as HTMLElement).matches?.(":focus-visible") && setFocused(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setFocused(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(index + 1, 1, { x: 1, y: 0.5 });
        else if (e.key === "ArrowLeft") go(index - 1, -1, { x: 0, y: 0.5 });
      }}
    >
      <style href="animbits-hero" precedence="animbits">
        {`[data-ab-hero]{position:relative;height:var(--ab-hero-h);overflow:hidden;color:#fff;background:#0c0d0f;isolation:isolate;font-family:inherit}
[data-ab-hero] .ab-hero-stage{position:absolute;inset:0;touch-action:pan-y;user-select:none;-webkit-user-select:none}
[data-ab-hero] .ab-hero-slide{position:absolute;inset:0;overflow:hidden;visibility:hidden;backface-visibility:hidden}
[data-ab-hero] .ab-hero-slide[data-state=on],[data-ab-hero] .ab-hero-slide[data-state=in],[data-ab-hero] .ab-hero-slide[data-state=out]{visibility:visible}
[data-ab-hero] .ab-hero-slide[data-state=in]{z-index:2}
[data-ab-hero] .ab-hero-slide[data-state=out]{z-index:1}
[data-ab-hero] .ab-hero-kb{position:absolute;inset:0;transform-origin:50% 50%;will-change:transform}
[data-ab-hero] .ab-hero-slide img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:50% 50%;will-change:transform;-webkit-user-drag:none}
[data-ab-hero] .ab-hero-fx{position:absolute;inset:0;z-index:3;pointer-events:none}
[data-ab-hero]::after{content:"";position:absolute;inset:0;z-index:4;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,calc(var(--ab-hero-shade) * .45)) 0%,transparent 28%,transparent 45%,rgba(0,0,0,var(--ab-hero-shade)) 100%)}
[data-ab-hero] .ab-hero-copy{position:absolute;left:clamp(20px,5vw,72px);right:clamp(20px,5vw,72px);bottom:clamp(96px,14vh,150px);z-index:5;max-width:780px;pointer-events:none}
[data-ab-hero] .ab-hero-copy>*{pointer-events:auto}
[data-ab-hero] .ab-hero-title{margin:0;font-size:clamp(38px,6.4vw,92px);line-height:.98;font-weight:700;letter-spacing:-.03em}
[data-ab-hero] .ab-hero-line{display:block;overflow:hidden;padding-bottom:.06em;margin-bottom:-.06em}
[data-ab-hero] .ab-hero-line>span{display:inline-block;animation:ab-hero-rise .95s cubic-bezier(.22,1,.36,1) both;animation-delay:calc(var(--d) * 90ms + 180ms)}
@keyframes ab-hero-rise{from{transform:translateY(110%) rotate(2deg)}}
[data-ab-hero] .ab-hero-text{margin:16px 0 0;font-size:clamp(15px,1.4vw,19px);opacity:.88;max-width:560px;animation:ab-hero-fade .8s ease both .45s}
[data-ab-hero] .ab-hero-meta{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0;padding:0;list-style:none;animation:ab-hero-fade .8s ease both .55s}
[data-ab-hero] .ab-hero-meta li{font-size:13px;padding:6px 12px;border-radius:99px;background:rgba(255,255,255,.14);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.22)}
[data-ab-hero] .ab-hero-cta{display:inline-flex;align-items:center;gap:10px;margin-top:24px;padding:13px 22px;border-radius:99px;background:#fff;color:#0c0d0f;font-weight:700;font-size:15px;text-decoration:none;animation:ab-hero-fade .8s ease both .65s;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
[data-ab-hero] .ab-hero-cta:hover{transform:translateY(-2px)}
[data-ab-hero] .ab-hero-cta:focus-visible,[data-ab-hero] button:focus-visible{outline:2px solid var(--ab-hero-accent);outline-offset:3px}
@keyframes ab-hero-fade{from{opacity:0;transform:translateY(14px)}}
[data-ab-hero] .ab-hero-bar{position:absolute;left:clamp(20px,5vw,72px);right:clamp(20px,5vw,72px);bottom:clamp(24px,4vh,40px);z-index:6;display:flex;align-items:center;gap:clamp(12px,2vw,28px)}
[data-ab-hero] .ab-hero-count{font-variant-numeric:tabular-nums;font-size:14px;font-weight:600;letter-spacing:.04em;white-space:nowrap}
[data-ab-hero] .ab-hero-count b{display:inline-block;min-width:2ch;font-size:22px;font-weight:700}
[data-ab-hero] .ab-hero-dots{flex:1;display:flex;gap:8px;min-width:0}
[data-ab-hero] .ab-hero-dot{all:unset;position:relative;flex:1;height:22px;cursor:pointer;max-width:120px}
[data-ab-hero] .ab-hero-dot::before,[data-ab-hero] .ab-hero-dot>span{content:"";position:absolute;left:0;right:0;top:10px;height:2px;border-radius:2px;background:rgba(255,255,255,.3)}
[data-ab-hero] .ab-hero-dot>span{background:var(--ab-hero-accent);transform-origin:0 50%;transform:scaleX(0)}
[data-ab-hero] .ab-hero-dot[aria-current=true]>span{transition:none}
[data-ab-hero] .ab-hero-btns{display:flex;gap:8px}
[data-ab-hero] .ab-hero-btn{all:unset;box-sizing:border-box;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;cursor:pointer;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.06);backdrop-filter:blur(10px);transition:background .25s,border-color .25s,transform .3s cubic-bezier(.34,1.56,.64,1)}
[data-ab-hero] .ab-hero-btn:hover{background:rgba(255,255,255,.2);border-color:#fff}
[data-ab-hero] .ab-hero-btn:active{transform:scale(.92)}
[data-ab-hero] .ab-hero-btn svg{width:18px;height:18px}
[data-ab-hero] .ab-hero-next{all:unset;box-sizing:border-box;position:absolute;right:clamp(20px,5vw,72px);bottom:clamp(96px,14vh,150px);z-index:6;display:grid;grid-template-columns:96px auto;gap:12px;align-items:center;padding:8px 14px 8px 8px;border-radius:14px;background:rgba(12,13,15,.42);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.18);cursor:pointer;max-width:300px;transition:transform .35s cubic-bezier(.22,1,.36,1),background .25s}
[data-ab-hero] .ab-hero-next:hover{transform:translateY(-3px);background:rgba(12,13,15,.6)}
[data-ab-hero] .ab-hero-next img{width:96px;height:64px;object-fit:cover;border-radius:8px;display:block}
[data-ab-hero] .ab-hero-next small{display:block;font-size:11px;opacity:.7;margin-bottom:2px}
[data-ab-hero] .ab-hero-next b{display:block;font-size:14px;line-height:1.25}
[data-ab-hero] .ab-hero-next[data-key]{animation:ab-hero-fade .6s ease both .3s}
[data-ab-hero] .ab-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
@media (max-width:760px){[data-ab-hero] .ab-hero-next{display:none}[data-ab-hero] .ab-hero-copy{bottom:96px}[data-ab-hero] .ab-hero-btn{width:42px;height:42px}[data-ab-hero] .ab-hero-dots{gap:5px}}
@media (prefers-reduced-motion:reduce){[data-ab-hero] .ab-hero-line>span,[data-ab-hero] .ab-hero-text,[data-ab-hero] .ab-hero-meta,[data-ab-hero] .ab-hero-cta,[data-ab-hero] .ab-hero-next{animation:none}}
${effect.css ?? ""}`}
      </style>
      <div
        ref={stageRef}
        id={`${uid}-stage`}
        className="ab-hero-stage"
        onPointerDown={(e) => {
          if (e.button === 0) swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
        }}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s || s.id !== e.pointerId) return;
          const dx = e.clientX - s.x, dy = e.clientY - s.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.2) {
            if (dx < 0) go(index + 1, 1, rel(e));
            else go(index - 1, -1, rel(e));
          }
        }}
      >
        {slides.map((s, i) => (
          <div
            key={i}
            className="ab-hero-slide"
            data-state={i === start ? "on" : "idle"}
            role="group"
            aria-roledescription="slide"
            aria-label={L.slide(i + 1, n)}
            aria-hidden={i !== index}
          >
            <div className="ab-hero-kb">
              <img src={s.image} alt={s.alt ?? ""} draggable={false} loading={i === start || i === (start + 1) % n ? "eager" : "lazy"} decoding="async" />
            </div>
          </div>
        ))}
      </div>
      <div className="ab-hero-copy" key={index} aria-live={auto && playing ? "off" : "polite"}>
        <h2 className="ab-hero-title">
          {typeof slides[index].title === "string"
            ? (slides[index].title as string).split("\n").map((line, k) => (
                <span className="ab-hero-line" key={k}>
                  <span style={{ ["--d" as string]: k }}>{line}</span>
                </span>
              ))
            : <span className="ab-hero-line"><span style={{ ["--d" as string]: 0 }}>{slides[index].title}</span></span>}
        </h2>
        {slides[index].text ? <p className="ab-hero-text">{slides[index].text}</p> : null}
        {slides[index].meta?.length ? (
          <ul className="ab-hero-meta">
            {slides[index].meta!.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        ) : null}
        {slides[index].cta ? (
          <a className="ab-hero-cta" href={slides[index].cta!.href}>
            {slides[index].cta!.label}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
          </a>
        ) : null}
      </div>
      {nextCard && n > 1 ? (
        <button
          type="button"
          className="ab-hero-next"
          key={`n${index}`}
          data-key=""
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect(), st = stageRef.current!.getBoundingClientRect();
            go(index + 1, 1, { x: (r.left + r.width / 2 - st.left) / st.width, y: (r.top + r.height / 2 - st.top) / st.height });
          }}
        >
          <img src={next.image} alt="" />
          <span>
            <small>{L.nextUp}</small>
            <b>{labelOf(next, (index + 1) % n)}</b>
          </span>
        </button>
      ) : null}
      {n > 1 && (showCounter || showProgress || showArrows || (auto && showPause)) ? (
        <div className="ab-hero-bar">
          {showCounter ? (
            <span className="ab-hero-count" aria-hidden="true">
              <b>{pad(index + 1)}</b> / {pad(n)}
            </span>
          ) : null}
          {showProgress ? (
          <div className="ab-hero-dots">
            {slides.map((s, i) => (
              <button
                key={i}
                type="button"
                className="ab-hero-dot"
                aria-label={labelOf(s, i)}
                aria-current={i === index}
                aria-controls={`${uid}-stage`}
                onClick={() => go(i, i > index ? 1 : -1, { x: i > index ? 1 : 0, y: 0.5 })}
              >
                <span
                  ref={(el) => {
                    if (el) progRef.current[i] = el;
                  }}
                  style={{ transform: auto ? (i < index ? "scaleX(1)" : "scaleX(0)") : i === index ? "scaleX(1)" : "scaleX(0)" }}
                />
              </button>
            ))}
          </div>
          ) : (
            <span style={{ flex: 1 }} />
          )}
          <div className="ab-hero-btns">
            {auto && showPause ? (
              <button type="button" className="ab-hero-btn" aria-label={playing ? L.pause : L.play} onClick={() => setPlaying((p) => !p)}>
                {playing ? (
                  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="2.6" height="10" rx="1" /><rect x="9.4" y="3" width="2.6" height="10" rx="1" /></svg>
                ) : (
                  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3l8 5-8 5z" /></svg>
                )}
              </button>
            ) : null}
            {showArrows ? (
              <>
                <button type="button" className="ab-hero-btn" aria-label={L.prev} onClick={() => go(index - 1, -1, { x: 0, y: 0.5 })}>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4" /></svg>
                </button>
                <button type="button" className="ab-hero-btn" aria-label={L.next} onClick={() => go(index + 1, 1, { x: 1, y: 0.5 })}>
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
      <span className="ab-sr" aria-live="polite">
        {L.slide(index + 1, n)}: {labelOf(slides[index], index)}
      </span>
    </div>
  );
}
