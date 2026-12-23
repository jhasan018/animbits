"use client";

import { useEffect, useRef } from "react";

type CountUpProps = {
  /** Final value. */
  to: number;
  /** Starting value. */
  from?: number;
  /** Seconds the count takes. */
  duration?: number;
  /** Seconds to wait after it comes into view. */
  delay?: number;
  /** Digits after the decimal point. */
  decimals?: number;
  /** Thousands separator, e.g. "," or "." or " ". Use "" for none. */
  separator?: string;
  /** Decimal mark, e.g. "." or ",". */
  decimalMark?: string;
  /** Text before the number, e.g. "$". */
  prefix?: string;
  /** Text after the number, e.g. "%" or "+". */
  suffix?: string;
  className?: string;
  /** Count only the first time it scrolls into view. */
  once?: boolean;
};

function format(value: number, decimals: number, separator: string, decimalMark: string) {
  const fixed = Math.abs(value).toFixed(decimals);
  const [int, frac] = fixed.split(".");
  const grouped = separator ? int.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : int;
  const sign = value < 0 && Number(fixed) !== 0 ? "-" : "";
  return sign + grouped + (frac ? decimalMark + frac : "");
}

export default function CountUp({
  to,
  from = 0,
  duration = 2,
  delay = 0,
  decimals = 0,
  separator = ",",
  decimalMark = ".",
  prefix = "",
  suffix = "",
  className = "",
  once = true,
}: CountUpProps) {
  const outRef = useRef<HTMLSpanElement>(null);
  const finalText = prefix + format(to, decimals, separator, decimalMark) + suffix;

  useEffect(() => {
    const out = outRef.current;
    if (!out) return;
    const render = (v: number) => {
      out.textContent = prefix + format(v, decimals, separator, decimalMark) + suffix;
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      render(to);
      return;
    }

    render(from);
    let raf = 0;
    let timeout: ReturnType<typeof setTimeout> | undefined;

    const run = () => {
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
      render(from);
      timeout = setTimeout(() => {
        const start = performance.now();
        const ms = Math.max(1, duration * 1000);
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / ms);
          const eased = 1 - Math.pow(1 - p, 4); // ease-out quart
          render(from + (to - from) * eased);
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      }, delay * 1000);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          run();
          if (once) io.disconnect();
        } else if (!once) {
          cancelAnimationFrame(raf);
          clearTimeout(timeout);
          render(from);
        }
      },
      { threshold: 0.3 },
    );
    io.observe(out);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
      io.disconnect();
    };
  }, [to, from, duration, delay, decimals, separator, decimalMark, prefix, suffix, once]);

  return (
    <span className={className} aria-label={finalText} role="text">
      <span ref={outRef} aria-hidden="true" style={{ fontVariantNumeric: "tabular-nums" }}>
        {prefix + format(from, decimals, separator, decimalMark) + suffix}
      </span>
    </span>
  );
}
