"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

type Unit = "days" | "hours" | "minutes" | "seconds";

type CountdownProps = {
  /** When it ends: a Date, a timestamp, or an ISO string (include the time zone, e.g. "2026-11-11T00:00:00+06:00"). */
  to: Date | number | string;
  /** Which units to show. */
  units?: Unit[];
  /** Labels under each unit, e.g. Bangla. */
  labels?: Partial<Record<Unit, string>>;
  /** "en" for 0–9, "bn" for ০–৯. */
  digits?: "en" | "bn";
  /** Shown in place of the clock when time is up. */
  completed?: ReactNode;
  onComplete?: () => void;
  className?: string;
  style?: CSSProperties;
  /** Class for each digit card (font, size, colors). */
  digitClassName?: string;
  /** Card colors. */
  cardColor?: string;
  textColor?: string;
};

const BN = "০১২৩৪৫৬৭৮৯";
const DEFAULT_LABELS: Record<Unit, string> = { days: "Days", hours: "Hours", minutes: "Minutes", seconds: "Seconds" };

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** One split-flap digit: the top half flips down to show the new number. */
function Flap({ ch, className }: { ch: string; className: string }) {
  const [shown, setShown] = useState(ch);
  const [prev, setPrev] = useState(ch);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (ch === shown) return;
    setPrev(shown);
    setShown(ch);
    setTick((t) => t + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ch]);
  const flipping = tick > 0 && prev !== shown;
  return (
    <span className={`ab-cd-digit ${className}`}>
      {/* Static halves: new number on top, old number on the bottom until the flap lands. */}
      <span className="ab-cd-half ab-cd-top"><span>{shown}</span></span>
      <span className="ab-cd-half ab-cd-bottom"><span>{flipping ? prev : shown}</span></span>
      {flipping ? (
        <>
          <span key={`a${tick}`} className="ab-cd-half ab-cd-top ab-cd-flap-a" onAnimationEnd={(e) => ((e.currentTarget as HTMLElement).style.visibility = "hidden")}><span>{prev}</span></span>
          <span key={`b${tick}`} className="ab-cd-half ab-cd-bottom ab-cd-flap-b" onAnimationEnd={() => setPrev(shown)}><span>{shown}</span></span>
        </>
      ) : null}
    </span>
  );
}

/**
 * A countdown with split-flap digits, for sales, launches and events. Bangla digits and labels are
 * one prop away. Screen readers get the time left once a minute, not every second.
 */
export default function Countdown({
  to,
  units = ["days", "hours", "minutes", "seconds"],
  labels = {},
  digits = "en",
  completed,
  onComplete,
  className = "",
  style,
  digitClassName = "",
  cardColor = "#1c1c1c",
  textColor = "#f5f5f5",
}: CountdownProps) {
  const end = useMemo(() => new Date(to).getTime(), [to]);
  const [now, setNow] = useState<number | null>(null);
  const doneRef = useRef(false);
  const doneCb = useRef(onComplete);
  doneCb.current = onComplete;

  useEffect(() => {
    doneRef.current = false;
    let tm: ReturnType<typeof setTimeout>;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      if (t >= end) {
        if (!doneRef.current) {
          doneRef.current = true;
          doneCb.current?.();
        }
        return;
      }
      // Wake just after the next whole second.
      tm = setTimeout(tick, 1000 - (t % 1000) + 15);
    };
    tick();
    const onVis = () => !document.hidden && (clearTimeout(tm), tick());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearTimeout(tm);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [end]);

  const L = { ...DEFAULT_LABELS, ...labels };
  const left = now == null ? null : end - now;
  if (left != null && left <= 0 && completed) return <div className={className} style={style}>{completed}</div>;
  const p = parts(left ?? 0);
  // The largest unit shown absorbs anything above it (e.g. 50 hours when days aren't shown).
  const top = units[0];
  if (top === "hours") p.hours += p.days * 24;
  if (top === "minutes") p.minutes += (p.days * 24 + p.hours) * 60;
  if (top === "seconds") p.seconds += ((p.days * 24 + p.hours) * 60 + p.minutes) * 60;
  const fmt = (n: number, u: Unit) => {
    const s = String(n).padStart(u === top ? 2 : 2, "0");
    return digits === "bn" ? s.replace(/\d/g, (d) => BN[+d]) : s;
  };
  const minuteText = left == null ? "" : units.filter((u) => u !== "seconds").map((u) => `${p[u]} ${L[u]}`).join(", ");

  return (
    <div className={className} data-ab-cd="" role="timer" aria-live="off" style={{ ["--ab-cd-card" as string]: cardColor, ["--ab-cd-ink" as string]: textColor, ...style }}>
      <style href="animbits-countdown" precedence="animbits">
        {`[data-ab-cd]{display:flex;flex-wrap:wrap;gap:clamp(10px,2vw,22px)}
[data-ab-cd] .ab-cd-unit{display:grid;justify-items:center;gap:10px}
[data-ab-cd] .ab-cd-row{display:flex;gap:4px}
[data-ab-cd] .ab-cd-digit{position:relative;display:inline-block;width:.78em;height:1.2em;font-size:clamp(40px,7vw,88px);font-weight:800;line-height:1.2em;color:var(--ab-cd-ink);perspective:4em;font-variant-numeric:tabular-nums}
[data-ab-cd] .ab-cd-half{position:absolute;left:0;right:0;height:50%;overflow:hidden;background:var(--ab-cd-card);text-align:center}
[data-ab-cd] .ab-cd-half>span{display:block;height:1.2em}
[data-ab-cd] .ab-cd-top{top:0;border-radius:.1em .1em 0 0;transform-origin:50% 100%}
[data-ab-cd] .ab-cd-bottom{bottom:0;border-radius:0 0 .1em .1em;transform-origin:50% 0}
[data-ab-cd] .ab-cd-bottom>span{transform:translateY(-50%)}
[data-ab-cd] .ab-cd-top::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:rgba(0,0,0,.45)}
[data-ab-cd] .ab-cd-flap-a{z-index:2;animation:ab-cd-a .3s cubic-bezier(.55,0,1,.45) forwards;backface-visibility:hidden}
[data-ab-cd] .ab-cd-flap-b{z-index:2;transform:rotateX(90deg);animation:ab-cd-b .3s cubic-bezier(0,.55,.45,1) .3s forwards}
@keyframes ab-cd-a{to{transform:rotateX(-90deg);filter:brightness(.7)}}
@keyframes ab-cd-b{from{transform:rotateX(90deg);filter:brightness(1.3)}to{transform:rotateX(0)}}
[data-ab-cd] .ab-cd-label{font-size:13px;font-weight:600;opacity:.65;letter-spacing:.02em}
[data-ab-cd] .ab-cd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){[data-ab-cd] .ab-cd-flap-a,[data-ab-cd] .ab-cd-flap-b{animation-duration:1ms;animation-delay:0s}}`}
      </style>
      <span className="ab-cd-sr" aria-live="polite">{minuteText}</span>
      {units.map((u) => {
        const s = left == null ? "--" : fmt(p[u], u);
        return (
          <div className="ab-cd-unit" key={u} aria-hidden="true">
            <div className="ab-cd-row">
              {[...s].map((ch, i) => (
                <Flap key={`${u}${s.length - i}`} ch={ch} className={digitClassName} />
              ))}
            </div>
            <span className="ab-cd-label">{L[u]}</span>
          </div>
        );
      })}
    </div>
  );
}
