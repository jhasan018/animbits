"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

type StatChartProps = {
  /** The number to count up to. */
  value: number;
  /** What the number means, shown under it. */
  label: ReactNode;
  /** "spark": a line of `data` draws itself. "ring": a ring fills to value / max. "bars": `data` as bars that grow. */
  variant?: "spark" | "ring" | "bars";
  /** Points for spark and bars, oldest first. */
  data?: number[];
  /** For the ring: the value of a full circle. */
  max?: number;
  /** Intl.NumberFormat options for the number. */
  format?: Intl.NumberFormatOptions;
  locale?: string;
  prefix?: string;
  suffix?: string;
  /** Length of the count and the drawing, in ms. */
  duration?: number;
  color?: string;
  trackColor?: string;
  /** Extra sentence for screen readers, such as "Up from 120 in January". */
  description?: string;
  className?: string;
  style?: CSSProperties;
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const SR: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const CSS = `
.ab-stat{margin:0;position:relative;display:grid;gap:.5em}
.ab-stat-num{font-variant-numeric:tabular-nums;line-height:1}
.ab-stat svg{display:block;overflow:visible}
.ab-stat[data-armed] .ab-stat-line{stroke-dashoffset:1}
.ab-stat[data-armed] .ab-stat-area{opacity:0}
.ab-stat[data-armed] .ab-stat-dot{transform:scale(0)}
.ab-stat[data-armed] .ab-stat-bar{transform:scaleY(0)}
.ab-stat .ab-stat-line{stroke-dasharray:1;stroke-dashoffset:0;transition:stroke-dashoffset var(--ab-stat-d) cubic-bezier(.65,0,.35,1)}
.ab-stat .ab-stat-area{transition:opacity calc(var(--ab-stat-d) * .6) ease calc(var(--ab-stat-d) * .5)}
.ab-stat .ab-stat-dot{position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;transition:transform .4s cubic-bezier(.34,1.56,.64,1) var(--ab-stat-d)}
.ab-stat .ab-stat-bar{transform-box:fill-box;transform-origin:50% 100%;transition:transform calc(var(--ab-stat-d) * .55) cubic-bezier(.22,1,.36,1)}
.ab-stat .ab-stat-ring{transition:stroke-dashoffset var(--ab-stat-d) cubic-bezier(.65,0,.35,1)}
.ab-stat-ringwrap{position:relative;display:grid;place-items:center;width:min(100%,220px)}
.ab-stat-ringwrap .ab-stat-num{position:absolute}
@media (prefers-reduced-motion:reduce){.ab-stat *{transition:none!important}}
`;

/**
 * A big number that counts up while a small chart draws beside it, when it scrolls into view.
 */
export default function StatChart({
  value,
  label,
  variant = "spark",
  data = [],
  max = 100,
  format,
  locale,
  prefix = "",
  suffix = "",
  duration = 1400,
  color = "currentColor",
  trackColor = "rgba(127,127,127,0.2)",
  description,
  className = "",
  style,
}: StatChartProps) {
  const gid = "ab-stat-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rootRef = useRef<HTMLElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);

  // Show as many decimals as the value has, unless a format says otherwise.
  const fmt = useMemo(() => {
    const decimals = Number.isInteger(value) ? 0 : Math.min(3, String(value).split(".")[1]?.length ?? 0);
    return new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals, ...format });
  }, [value, locale, JSON.stringify(format)]); // eslint-disable-line react-hooks/exhaustive-deps
  const text = (n: number) => `${prefix}${fmt.format(n)}${suffix}`;
  const pct = Math.max(0, Math.min(1, value / (max || 1)));

  // Hide the drawing before first paint, then play it when the stat scrolls into view.
  useIsoLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.setAttribute("data-armed", "");
    if (numRef.current) numRef.current.textContent = text(0);
    if (ringRef.current) ringRef.current.style.strokeDashoffset = "100";
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        void root.offsetWidth;
        root.removeAttribute("data-armed");
        if (ringRef.current) ringRef.current.style.strokeDashoffset = String(100 - pct * 100);
        const t0 = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - t0) / duration);
          const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
          if (numRef.current) numRef.current.textContent = text(value * eased);
          if (t < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 }
    );
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      root.removeAttribute("data-armed");
      if (numRef.current) numRef.current.textContent = text(value);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, variant, duration, pct]);

  // Chart geometry in a 100 × 32 box (spark, bars).
  const lo = Math.min(...data, 0);
  const hi = Math.max(...data, 1);
  const pts = data.map((d, i) => [data.length > 1 ? (i / (data.length - 1)) * 100 : 50, 30 - ((d - lo) / (hi - lo || 1)) * 28] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const last = pts[pts.length - 1];

  const number = (
    <span ref={numRef} className="ab-stat-num" aria-hidden="true">
      {text(value)}
    </span>
  );
  const vars = { "--ab-stat-d": `${duration}ms`, ...style } as CSSProperties;

  return (
    <figure ref={rootRef} className={`ab-stat ${className}`} style={vars}>
      <style href="animbits-stat-chart" precedence="animbits">
        {CSS}
      </style>
      <span style={SR}>
        {text(value)}
        {description ? `. ${description}` : ""}
      </span>
      {variant === "ring" ? (
        <div className="ab-stat-ringwrap">
          <svg viewBox="0 0 100 100" width="100%" aria-hidden="true" style={{ transform: "rotate(-90deg)" }}>
            <circle cx="50" cy="50" r="44" fill="none" stroke={trackColor} strokeWidth="8" />
            <circle
              ref={ringRef}
              className="ab-stat-ring"
              cx="50"
              cy="50"
              r="44"
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              style={{ strokeDashoffset: 100 - pct * 100 }}
            />
          </svg>
          {number}
        </div>
      ) : (
        number
      )}
      {variant === "spark" && pts.length > 1 ? (
        <div style={{ position: "relative" }} aria-hidden="true">
          <svg viewBox="0 0 100 32" preserveAspectRatio="none" width="100%" height="48">
            <defs>
              <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={color} stopOpacity="0.25" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="ab-stat-area" d={`${line} L100 32 L0 32 Z`} fill={`url(#${gid})`} />
            <path className="ab-stat-line" d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" pathLength={1} />
          </svg>
          {last ? <span className="ab-stat-dot" style={{ left: `${last[0]}%`, top: `${(last[1] / 32) * 100}%`, background: color }} /> : null}
        </div>
      ) : null}
      {variant === "bars" && data.length ? (
        <svg viewBox={`0 0 ${data.length * 10} 32`} preserveAspectRatio="none" width="100%" height="48" aria-hidden="true">
          {data.map((d, i) => {
            const h = Math.max(1, ((d - lo) / (hi - lo || 1)) * 30 + 2);
            return <rect key={i} className="ab-stat-bar" x={i * 10 + 1.5} y={32 - h} width="7" height={h} rx="1" fill={color} style={{ transitionDelay: `${(i / data.length) * duration * 0.45}ms` }} />;
          })}
        </svg>
      ) : null}
      <figcaption>{label}</figcaption>
    </figure>
  );
}
