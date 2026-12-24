"use client";

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";

type MortgageCalculatorProps = {
  /** Starting property price. */
  price?: number;
  /** Starting down payment, % of the price. */
  downPercent?: number;
  /** Starting yearly interest rate, %. */
  rate?: number;
  /** Starting loan length in years. */
  years?: number;
  /** Price slider range. */
  priceRange?: [number, number];
  /** Money format, e.g. (n) => "৳" + n.toLocaleString("en-IN"). */
  format?: (n: number) => string;
  /** Colours for the loan and the interest. */
  colors?: [string, string];
  /** Called whenever the result changes. */
  onChange?: (r: { monthly: number; loan: number; interest: number; total: number }) => void;
  labels?: {
    price?: string;
    down?: string;
    rate?: string;
    years?: string;
    monthly?: string;
    loan?: string;
    interest?: string;
    total?: string;
    perMonth?: string;
  };
  className?: string;
  style?: CSSProperties;
};

const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

/** A home-loan calculator: drag the sliders and the monthly payment counts to its new value while the ring re-splits loan and interest. */
export default function MortgageCalculator({
  price = 12000000,
  downPercent = 20,
  rate = 9.5,
  years = 20,
  priceRange = [2000000, 100000000],
  format = bdt,
  colors = ["#3b82f6", "#93c5fd"],
  onChange,
  labels = {},
  className = "",
  style,
}: MortgageCalculatorProps) {
  const L = {
    price: "Property price",
    down: "Down payment",
    rate: "Interest rate",
    years: "Loan term",
    monthly: "Monthly payment",
    loan: "Loan amount",
    interest: "Total interest",
    total: "Total cost of the loan",
    perMonth: "/month",
    ...labels,
  };
  const uid = useId();
  const [p, setP] = useState(price);
  const [d, setD] = useState(downPercent);
  const [r, setR] = useState(rate);
  const [y, setY] = useState(years);
  const res = useMemo(() => {
    const loan = p * (1 - d / 100), m = r / 100 / 12, k = y * 12;
    const monthly = m ? (loan * m) / (1 - Math.pow(1 + m, -k)) : loan / k;
    const total = monthly * k;
    return { monthly, loan, interest: total - loan, total };
  }, [p, d, r, y]);
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => cb.current?.(res), [res]);

  // Count the monthly figure to its new value.
  const [shown, setShown] = useState(res.monthly);
  const shownRef = useRef(res.monthly);
  useEffect(() => {
    const from = shownRef.current, to = res.monthly;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shownRef.current = to;
      return setShown(to);
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 500), e = 1 - Math.pow(1 - t, 3);
      shownRef.current = from + (to - from) * e;
      setShown(shownRef.current);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [res.monthly]);

  const share = res.total ? res.loan / res.total : 1;
  const R = 70, C = 2 * Math.PI * R;
  const field = (id: string, label: string, value: number, set: (n: number) => void, min: number, max: number, step: number, text: string) => (
    <div className="ab-mc-field">
      <div className="ab-mc-row">
        <label htmlFor={`${uid}-${id}`}>{label}</label>
        <output htmlFor={`${uid}-${id}`}>{text}</output>
      </div>
      <input
        id={`${uid}-${id}`}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        style={{ ["--ab-mc-fill" as string]: `${((value - min) / (max - min)) * 100}%` }}
      />
    </div>
  );

  return (
    <div className={className} data-ab-mc="" style={{ ["--ab-mc-a" as string]: colors[0], ["--ab-mc-b" as string]: colors[1], ...style }}>
      <style href="animbits-mortgage" precedence="animbits">
        {`[data-ab-mc]{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:clamp(20px,4vw,48px);align-items:center;padding:clamp(18px,3vw,32px);border-radius:20px;border:1px solid rgba(127,127,127,.22);background:rgba(127,127,127,.05)}
[data-ab-mc] .ab-mc-fields{display:grid;gap:22px}
[data-ab-mc] .ab-mc-row{display:flex;justify-content:space-between;gap:10px;font-size:14px;margin-bottom:10px}
[data-ab-mc] .ab-mc-row label{opacity:.75}
[data-ab-mc] .ab-mc-row output{font-weight:700;font-variant-numeric:tabular-nums}
[data-ab-mc] input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:6px;background:linear-gradient(90deg,var(--ab-mc-a) var(--ab-mc-fill),rgba(127,127,127,.25) var(--ab-mc-fill));outline:none;cursor:pointer;margin:0}
[data-ab-mc] input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;border:3px solid var(--ab-mc-a);box-shadow:0 2px 8px rgba(0,0,0,.25);transition:transform .2s}
[data-ab-mc] input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid var(--ab-mc-a)}
[data-ab-mc] input[type=range]:active::-webkit-slider-thumb{transform:scale(1.2)}
[data-ab-mc] input[type=range]:focus-visible{box-shadow:0 0 0 3px color-mix(in srgb,var(--ab-mc-a) 40%,transparent)}
[data-ab-mc] .ab-mc-out{display:grid;justify-items:center;gap:18px;text-align:center}
[data-ab-mc] .ab-mc-ring{position:relative;width:min(240px,100%);aspect-ratio:1}
[data-ab-mc] .ab-mc-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
[data-ab-mc] .ab-mc-ring circle{fill:none;stroke-width:16;transition:stroke-dasharray .6s cubic-bezier(.22,1,.36,1),stroke-dashoffset .6s cubic-bezier(.22,1,.36,1)}
[data-ab-mc] .ab-mc-mid{position:absolute;inset:0;display:grid;place-content:center;gap:2px}
[data-ab-mc] .ab-mc-mid small{font-size:12px;opacity:.7}
[data-ab-mc] .ab-mc-mid b{font-size:clamp(20px,2.6vw,28px);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
[data-ab-mc] .ab-mc-legend{display:grid;gap:8px;width:100%;font-size:14px}
[data-ab-mc] .ab-mc-legend div{display:flex;justify-content:space-between;gap:12px}
[data-ab-mc] .ab-mc-legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:8px;vertical-align:0}
[data-ab-mc] .ab-mc-legend span{opacity:.75}
[data-ab-mc] .ab-mc-legend b{font-variant-numeric:tabular-nums}
@media (max-width:720px){[data-ab-mc]{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){[data-ab-mc] .ab-mc-ring circle{transition:none}}`}
      </style>
      <div className="ab-mc-fields">
        {field("price", L.price, p, setP, priceRange[0], priceRange[1], Math.max(1, Math.round((priceRange[1] - priceRange[0]) / 200 / 100000) * 100000), format(p))}
        {field("down", L.down, d, setD, 0, 90, 1, `${d}% · ${format((p * d) / 100)}`)}
        {field("rate", L.rate, r, setR, 1, 20, 0.1, `${r.toFixed(1)}%`)}
        {field("years", L.years, y, setY, 1, 30, 1, `${y} ${y === 1 ? "year" : "years"}`)}
      </div>
      <div className="ab-mc-out">
        <div className="ab-mc-ring">
          <svg viewBox="0 0 180 180" aria-hidden="true">
            <circle cx="90" cy="90" r={R} stroke="var(--ab-mc-b)" strokeDasharray={`${C} ${C}`} />
            <circle cx="90" cy="90" r={R} stroke="var(--ab-mc-a)" strokeDasharray={`${C * share} ${C}`} strokeLinecap="round" />
          </svg>
          <div className="ab-mc-mid" aria-live="polite">
            <small>{L.monthly}</small>
            <b>{format(shown)}</b>
            <small>{L.perMonth}</small>
          </div>
        </div>
        <div className="ab-mc-legend">
          <div>
            <span><i style={{ background: "var(--ab-mc-a)" }} />{L.loan}</span>
            <b>{format(res.loan)}</b>
          </div>
          <div>
            <span><i style={{ background: "var(--ab-mc-b)" }} />{L.interest}</span>
            <b>{format(res.interest)}</b>
          </div>
          <div style={{ borderTop: "1px solid rgba(127,127,127,.25)", paddingTop: 8 }}>
            <span>{L.total}</span>
            <b>{format(res.total)}</b>
          </div>
        </div>
      </div>
    </div>
  );
}
