"use client";

import { useMemo, type CSSProperties } from "react";

type RollingNumberProps = {
  value: number;
  /** Locale for digits and separators: "en-US", "bn-BD" (০১২…), "hi-IN"… */
  locale?: string;
  /** Intl.NumberFormat options: currency, decimals, compact notation… */
  format?: Intl.NumberFormatOptions;
  /** Length of the roll, in ms. */
  duration?: number;
  /** Extra delay per digit from the right, in ms, so digits settle one after another. */
  stagger?: number;
  /** Height of each digit cell relative to the font size. Raise it for scripts with tall glyphs. */
  lineHeight?: number;
  /** Announce the new value to screen readers when it changes. */
  announce?: boolean;
  className?: string;
  style?: CSSProperties;
};

const SR: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", clipPath: "inset(50%)", whiteSpace: "nowrap" };

/**
 * A number whose digits roll to the new value when it changes, such as a price switching from monthly to yearly.
 * Uses Intl.NumberFormat, so currencies, separators and local digits (Bangla ০–৯) are correct.
 */
export default function RollingNumber({
  value,
  locale = "en-US",
  format,
  duration = 700,
  stagger = 40,
  lineHeight = 1.3,
  announce = true,
  className = "",
  style,
}: RollingNumberProps) {
  const fmtKey = JSON.stringify(format ?? {});
  const formatter = useMemo(() => new Intl.NumberFormat(locale, format), [locale, fmtKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // The ten digit glyphs of this locale, in order.
  const digits = useMemo(() => {
    const plain = new Intl.NumberFormat(locale, { useGrouping: false, numberingSystem: format?.numberingSystem } as Intl.NumberFormatOptions);
    return Array.from({ length: 10 }, (_, d) => plain.format(d));
  }, [locale, format?.numberingSystem]);

  const text = formatter.format(value);
  const chars = Array.from(text);
  const h = `${lineHeight}em`;

  return (
    <span className={className} style={{ display: "inline-block", position: "relative", whiteSpace: "nowrap", ...style }}>
      <span style={SR} aria-live={announce ? "polite" : undefined} aria-atomic="true">
        {text}
      </span>
      <span aria-hidden="true" style={{ display: "inline-flex", fontVariantNumeric: "tabular-nums", lineHeight: h, height: h, overflow: "hidden", verticalAlign: "bottom" }}>
        {chars.map((ch, i) => {
          // Keyed from the right, so the units digit keeps its column when the number grows.
          const fromRight = chars.length - 1 - i;
          const d = digits.indexOf(ch);
          if (d < 0)
            return (
              <span key={`s${fromRight}-${ch}`} style={{ display: "inline-block", height: h }}>
                {ch === " " || ch === "\u00a0" || ch === "\u202f" ? "\u00a0" : ch}
              </span>
            );
          return (
            <span key={`d${fromRight}`} style={{ display: "inline-block", height: h, overflow: "hidden" }}>
              <span
                className="ab-rn-col"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  transform: `translateY(-${d * lineHeight}em)`,
                  transition: `transform ${duration}ms cubic-bezier(0.22, 1, 0.36, 1) ${fromRight * stagger}ms`,
                }}
              >
                {digits.map((g, k) => (
                  <span key={k} style={{ height: h, textAlign: "center" }}>
                    {g}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
      <style href="animbits-rolling-number" precedence="animbits">
        {"@media (prefers-reduced-motion:reduce){.ab-rn-col{transition:none!important}}"}
      </style>
    </span>
  );
}
