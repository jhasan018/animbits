"use client";

import { Children, isValidElement, useEffect, useId, useRef, type ReactElement, type ReactNode } from "react";

type MilestoneProps = {
  /** Small text above the title, such as a year or a date. */
  label?: ReactNode;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/** One milestone of a <ScrollTimeline>. */
export function Milestone(_: MilestoneProps) {
  return null;
}

type ScrollTimelineProps = {
  /** <Milestone> elements, in order. */
  children: ReactNode;
  /** "alternate" puts milestones on both sides of the line on wide screens; "left" keeps them all on one side. */
  layout?: "left" | "alternate";
  /** Below this width (px) "alternate" falls back to "left". */
  breakpoint?: number;
  /** How far the line swings sideways between milestones, in px (alternate layout). 0 = straight. */
  bend?: number;
  /** Color of the drawn line and reached dots. */
  color?: string;
  /** Color of the line still to come. */
  trackColor?: string;
  lineWidth?: number;
  dotSize?: number;
  /** Where on the screen the line's tip sits while you scroll, 0 (top) to 1 (bottom). */
  readingLine?: number;
  /** Fill of a dot not yet reached: match your page background so the line doesn't show through. */
  dotFill?: string;
  /** Fade each milestone in when the line reaches it. */
  reveal?: boolean;
  className?: string;
};

/**
 * A timeline whose line draws itself as you scroll, lighting up each milestone it reaches.
 *
 *   <ScrollTimeline>
 *     <Milestone label="2019" title="Founded">Two people, one room in Dhanmondi.</Milestone>
 *     <Milestone label="2022" title="First museum">…</Milestone>
 *   </ScrollTimeline>
 */
export default function ScrollTimeline({
  children,
  layout = "alternate",
  breakpoint = 768,
  bend = 56,
  color = "currentColor",
  trackColor = "rgba(127,127,127,0.3)",
  lineWidth = 3,
  dotSize = 14,
  readingLine = 0.6,
  dotFill = "#ffffff",
  reveal = true,
  className = "",
}: ScrollTimelineProps) {
  const uid = "ab-tl-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const trackRef = useRef<SVGPathElement>(null);
  const drawRef = useRef<SVGPathElement>(null);

  const items = Children.toArray(children).filter((c): c is ReactElement<MilestoneProps> => isValidElement(c));

  useEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    const track = trackRef.current;
    const draw = drawRef.current;
    if (!root || !svg || !track || !draw) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wide = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const lis = () => Array.from(root.querySelectorAll<HTMLElement>(`.${uid}-item`));

    let samples: { len: number; y: number }[] = [];
    let total = 0;
    let dotYs: number[] = [];

    // Build the path through the dot centres, then sample it so scroll position maps to path length.
    const layoutPath = () => {
      const rr = root.getBoundingClientRect();
      const dots = lis().map((li) => li.querySelector<HTMLElement>(`.${uid}-dot`)!.getBoundingClientRect());
      const pts = dots.map((d) => ({ x: d.left + d.width / 2 - rr.left, y: d.top + d.height / 2 - rr.top }));
      dotYs = pts.map((p) => p.y);
      svg.setAttribute("viewBox", `0 0 ${rr.width} ${rr.height}`);
      svg.setAttribute("width", String(rr.width));
      svg.setAttribute("height", String(rr.height));
      if (!pts.length) return;
      const swing = layout === "alternate" && wide.matches ? bend : 0;
      let d = `M ${pts[0].x} 0 L ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1];
        const b = pts[i];
        const dir = i % 2 ? 1 : -1;
        const dy = b.y - a.y;
        d += ` C ${a.x + swing * dir} ${a.y + dy * 0.35}, ${b.x + swing * dir} ${b.y - dy * 0.35}, ${b.x} ${b.y}`;
      }
      const last = pts[pts.length - 1];
      d += ` L ${last.x} ${rr.height}`;
      track.setAttribute("d", d);
      draw.setAttribute("d", d);
      total = draw.getTotalLength();
      samples = [];
      const N = Math.max(60, Math.min(600, Math.round(total / 8)));
      for (let i = 0; i <= N; i++) {
        const len = (total * i) / N;
        samples.push({ len, y: draw.getPointAtLength(len).y });
      }
      draw.style.strokeDasharray = `${total}`;
      update();
    };

    const lengthAtY = (y: number) => {
      if (!samples.length) return 0;
      if (y <= samples[0].y) return 0;
      let lo = 0;
      let hi = samples.length - 1;
      if (y >= samples[hi].y) return total;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].y < y) lo = mid;
        else hi = mid;
      }
      const a = samples[lo];
      const b = samples[hi];
      return a.len + ((y - a.y) / Math.max(0.001, b.y - a.y)) * (b.len - a.len);
    };

    const update = () => {
      raf = 0;
      const rr = root.getBoundingClientRect();
      const y = reduced ? Infinity : window.innerHeight * readingLine - rr.top;
      draw.style.strokeDashoffset = `${total - lengthAtY(y)}`;
      lis().forEach((li, i) => {
        if (dotYs[i] !== undefined && dotYs[i] <= y) li.setAttribute("data-reached", "");
        else li.removeAttribute("data-reached");
      });
    };
    let raf = 0;
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    let listening = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !listening) {
          listening = true;
          window.addEventListener("scroll", onScroll, { passive: true });
          onScroll();
        } else if (!e.isIntersecting && listening) {
          listening = false;
          window.removeEventListener("scroll", onScroll);
          update(); // settle fully drawn / undrawn when leaving
        }
      },
      { rootMargin: "20% 0px" }
    );
    const ro = new ResizeObserver(() => layoutPath());
    ro.observe(root);
    wide.addEventListener("change", layoutPath);
    io.observe(root);
    root.setAttribute("data-ready", "");
    layoutPath();
    return () => {
      io.disconnect();
      ro.disconnect();
      wide.removeEventListener("change", layoutPath);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [uid, layout, breakpoint, bend, readingLine, items.length]);

  const u = `.${uid}`;
  const css = `
${u}{position:relative}
${u}-svg{position:absolute;inset:0;pointer-events:none;overflow:visible}
${u} ol{list-style:none;margin:0;padding:0;position:relative}
${u}-item{position:relative;padding:0 0 clamp(48px,8vw,96px) ${dotSize * 2 + 24}px}
${u}-dot{position:absolute;left:${dotSize}px;top:.35em;width:${dotSize}px;height:${dotSize}px;margin-left:-${dotSize / 2}px;border-radius:50%;background:${dotFill};box-shadow:0 0 0 ${lineWidth}px ${trackColor};transition:background .3s,box-shadow .3s,transform .4s cubic-bezier(.34,1.56,.64,1)}
${u}-item[data-reached] ${u}-dot{background:${color};box-shadow:0 0 0 ${lineWidth}px ${color};transform:scale(1.25)}
${reveal ? `${u}[data-ready] ${u}-card{opacity:.25;transform:translateY(16px);transition:opacity .5s,transform .6s cubic-bezier(.22,1,.36,1)}
${u}[data-ready] ${u}-item[data-reached] ${u}-card{opacity:1;transform:none}` : ""}
${u}-label{font-size:.85em;opacity:.7;margin:0 0 .25em}
${u}-title{margin:0 0 .35em;font-size:1.4em;line-height:1.15}
${
  layout === "alternate"
    ? `@media (min-width:${breakpoint}px){
${u}-item{width:50%;padding:0 calc(${dotSize}px + 32px) clamp(56px,8vw,110px) 0;text-align:right}
${u}-item:nth-child(even){margin-left:50%;padding:0 0 clamp(56px,8vw,110px) calc(${dotSize}px + 32px);text-align:left}
${u}-item ${u}-dot{left:auto;right:0;margin:0 -${dotSize / 2}px 0 0}
${u}-item:nth-child(even) ${u}-dot{right:auto;left:0;margin:0 0 0 -${dotSize / 2}px}
}`
    : ""
}
@media (prefers-reduced-motion:reduce){${u} *{transition:none!important}${u}[data-ready] ${u}-card{opacity:1;transform:none}}
`;

  return (
    <div ref={rootRef} className={`${uid} ${className}`}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <svg ref={svgRef} className={`${uid}-svg`} aria-hidden="true">
        <path ref={trackRef} fill="none" stroke={trackColor} strokeWidth={lineWidth} strokeLinecap="round" />
        <path ref={drawRef} fill="none" stroke={color} strokeWidth={lineWidth} strokeLinecap="round" />
      </svg>
      <ol>
        {items.map((m, i) => (
          <li key={i} className={`${uid}-item ${m.props.className ?? ""}`}>
            <span className={`${uid}-dot`} aria-hidden="true" />
            <div className={`${uid}-card`}>
              {m.props.label ? <p className={`${uid}-label`}>{m.props.label}</p> : null}
              {m.props.title ? <h3 className={`${uid}-title`}>{m.props.title}</h3> : null}
              {m.props.children}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
