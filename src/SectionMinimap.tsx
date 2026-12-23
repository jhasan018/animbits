"use client";

import { useEffect, useRef, useState } from "react";

type Section = { id: string; label: string };

type SectionMinimapProps = {
  /** Which elements count as sections. Each needs an id. */
  selector?: string;
  /** Side of the screen. */
  side?: "left" | "right";
  /** Color of the filled part and the labels. */
  color?: string;
  /** Color of the unfilled track. */
  trackColor?: string;
  /** "difference" keeps it visible over both light and dark sections (use white). */
  blendMode?: "normal" | "difference";
  /** When labels show: on hover/focus, always, or only for the active section. */
  labels?: "hover" | "always" | "active";
  /** Total height of the rail. Any CSS length. */
  height?: string;
  /** Hide below this viewport width (px). 0 = never hide. */
  hideBelow?: number;
  /** Accessible name of the navigation. */
  ariaLabel?: string;
  className?: string;
  zIndex?: number;
};

/**
 * A slim rail at the edge of the screen with one segment per section, sized to the section.
 * Segments fill as you read, and each one is a link that jumps to its section.
 *
 * Label each section with data-minimap-label, aria-label, or its first heading:
 *   <section id="work" data-minimap-label="Work">…</section>
 */
export default function SectionMinimap({
  selector = "section[id]",
  side = "right",
  color = "#ffffff",
  trackColor = "rgba(127,127,127,0.45)",
  blendMode = "difference",
  labels = "hover",
  height = "50vh",
  hideBelow = 640,
  ariaLabel = "Sections",
  className = "",
  zIndex = 900,
}: SectionMinimapProps) {
  const [sections, setSections] = useState<Section[]>([]);
  const [sizes, setSizes] = useState<number[]>([]);
  const [active, setActive] = useState(-1);
  const fillsRef = useRef<(HTMLSpanElement | null)[]>([]);

  // Find sections and their labels; watch for size changes.
  useEffect(() => {
    let last = "";
    const read = () => {
      const els = Array.from(document.querySelectorAll<HTMLElement>(selector)).filter((el) => el.id);
      const next = els.map((el) => ({
        id: el.id,
        label:
          el.dataset.minimapLabel ||
          el.getAttribute("aria-label") ||
          el.querySelector("h1, h2, h3")?.textContent?.trim() ||
          el.id,
      }));
      const hs = els.map((el) => el.offsetHeight);
      const total = hs.reduce((a, b) => a + b, 0) || 1;
      const ratios = hs.map((h) => Math.round((h / total) * 1000) / 1000);
      // Only update when something actually changed, so re-renders don't feed back into this.
      const key = JSON.stringify([next, ratios]);
      if (key === last) return;
      last = key;
      setSections(next);
      setSizes(ratios);
    };
    read();
    const ro = new ResizeObserver(() => read());
    ro.observe(document.body);
    return () => ro.disconnect();
  }, [selector]);

  // Fill each segment as you read through its section.
  useEffect(() => {
    if (!sections.length) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight / 2;
      let current = -1;
      sections.forEach((s, i) => {
        const el = document.getElementById(s.id);
        const fill = fillsRef.current[i];
        if (!el || !fill) return;
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (line - r.top) / Math.max(1, r.height)));
        fill.style.transform = `scaleY(${p})`;
        if (r.top <= line && r.bottom > line) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  const jump = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
    // Move focus for keyboard and screen-reader users, without a second scroll.
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  };

  if (!sections.length) return null;
  const css = `
.ab-mm{position:fixed;top:50%;transform:translateY(-50%);${side}:clamp(10px,1.6vw,24px);height:${height};z-index:${zIndex};mix-blend-mode:${blendMode};color:${color};font:inherit}
.ab-mm ol{list-style:none;margin:0;padding:0;height:100%;display:flex;flex-direction:column;gap:6px}
.ab-mm li{position:relative;min-height:8px}
.ab-mm a{position:absolute;inset:-2px -10px;display:block;color:inherit;text-decoration:none;outline-offset:2px}
.ab-mm .bar{position:absolute;top:0;bottom:0;${side}:0;width:3px;border-radius:3px;background:${trackColor};overflow:hidden;transition:width .2s}
.ab-mm .fill{position:absolute;inset:0;background:${color};transform-origin:50% 0;transform:scaleY(0)}
.ab-mm li[data-active] .bar,.ab-mm a:hover .bar,.ab-mm a:focus-visible .bar{width:5px}
.ab-mm .lbl{position:absolute;top:50%;${side}:18px;transform:translateY(-50%) translateX(${side === "right" ? "6px" : "-6px"});white-space:nowrap;font-size:13px;font-weight:600;line-height:1;opacity:0;pointer-events:none;transition:opacity .2s,transform .25s cubic-bezier(.22,1,.36,1)}
${labels === "always" ? ".ab-mm .lbl{opacity:1;transform:translateY(-50%)}" : ""}
${labels === "active" ? ".ab-mm li[data-active] .lbl{opacity:1;transform:translateY(-50%)}" : ""}
.ab-mm a:hover .lbl,.ab-mm a:focus-visible .lbl{opacity:1;transform:translateY(-50%)}
${hideBelow ? `@media (max-width:${hideBelow - 0.02}px){.ab-mm{display:none}}` : ""}
@media (prefers-reduced-motion:reduce){.ab-mm *{transition:none!important}}
`;

  return (
    <nav className={`ab-mm ${className}`} aria-label={ariaLabel}>
      <style href={`animbits-section-minimap-${hash(css)}`} precedence="animbits">
        {css}
      </style>
      <ol>
        {sections.map((s, i) => (
          <li key={s.id} style={{ flex: `${Math.max(sizes[i] ?? 0, 0.02)} 1 0` }} data-active={i === active ? "" : undefined}>
            <a href={`#${s.id}`} onClick={(e) => jump(e, s.id)} aria-current={i === active ? "location" : undefined}>
              <span className="bar" aria-hidden="true">
                <span className="fill" ref={(el) => {
                    fillsRef.current[i] = el;
                  }} />
              </span>
              <span className="lbl">{s.label}</span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
