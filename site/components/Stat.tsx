"use client";

import { RollingNumber } from "animbits/rolling-number";
import { StatChart } from "animbits/stat-chart";
import { useEffect, useRef, useState } from "react";

/** A number that rolls up from zero the first time it scrolls into view. */
type Chart = { variant: "spark" | "ring" | "bars"; data?: number[]; max?: number; description?: string };

export default function Stat({ value, label, format, locale, suffix, chart }: { value: number; label: string; format?: Intl.NumberFormatOptions; locale?: string; suffix?: string; chart?: Chart }) {
  if (chart)
    return (
      <StatChart
        className="stat stat-chart"
        value={value}
        label={<span className="muted">{label}</span>}
        suffix={suffix}
        format={format}
        locale={locale}
        variant={chart.variant}
        data={chart.data}
        max={chart.max}
        description={chart.description}
        color="#000"
        trackColor="#e6e6e6"
      />
    );
  return <RollingStat value={value} label={label} format={format} locale={locale} suffix={suffix} />;
}

function RollingStat({ value, label, format, locale, suffix }: { value: number; label: string; format?: Intl.NumberFormatOptions; locale?: string; suffix?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setShown(value);
        io.disconnect();
      }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return (
    <div className="stat" ref={ref}>
      <span className="n">
        <RollingNumber value={shown} format={format} locale={locale} lineHeight={1.05} duration={1200} stagger={70} announce={false} />
        {suffix}
      </span>
      <span className="muted">{label}</span>
    </div>
  );
}
