"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type Swatch = { name: string; color: string; image: string };

type SwatchMorphProps = {
  /** One entry per color: its name, the swatch color, and the product photo in that color. */
  options: Swatch[];
  /** Description of the product for screen readers; the color name is added to it. */
  alt: string;
  /** Selected color name (controlled). */
  value?: string;
  /** First color (uncontrolled). Defaults to the first option. */
  defaultValue?: string;
  onChange?: (name: string) => void;
  /** "fill": the new color rises like liquid. "ripple": it spreads as a blob from the swatch you picked. */
  transition?: "fill" | "ripple";
  /** Length of the change, in ms. */
  duration?: number;
  /** Shape of the photo. */
  aspectRatio?: string;
  /** Heading for the swatches (for screen readers and, if showLegend, on screen). */
  legend?: ReactNode;
  showLegend?: boolean;
  className?: string;
  style?: CSSProperties;
};

const NS = "http://www.w3.org/2000/svg";
const CSS = `
.ab-sw-stage{position:relative;overflow:hidden}
.ab-sw-stage>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.ab-sw-stage>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ab-sw fieldset{border:0;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.ab-sw legend{padding:0;margin:0 0 8px;font-size:14px;font-weight:600}
.ab-sw legend[data-hidden]{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.ab-sw label{position:relative;display:inline-grid;place-items:center;cursor:pointer}
.ab-sw input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}
.ab-sw .dot{width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.15);transition:transform .25s cubic-bezier(.34,1.56,.64,1)}
.ab-sw label::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid transparent;transition:border-color .2s}
.ab-sw input:checked+.dot{transform:scale(.82)}
.ab-sw label:has(input:checked)::after{border-color:currentColor}
.ab-sw label:has(input:focus-visible)::after{border-color:currentColor;outline:2px solid currentColor;outline-offset:3px}
.ab-sw .ab-sw-name{margin-left:6px;font-size:14px}
`;

/**
 * Color swatches for a product. Picking one changes the photo with a liquid transition.
 * The swatches are real radio buttons, so keyboards and screen readers work as usual.
 */
export default function SwatchMorph({
  options,
  alt,
  value,
  defaultValue,
  onChange,
  transition = "fill",
  duration = 900,
  aspectRatio = "1",
  legend = "Color",
  showLegend = false,
  className = "",
  style,
}: SwatchMorphProps) {
  const uid = "ab-sw-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const [own, setOwn] = useState(defaultValue ?? options[0]?.name);
  const selected = value ?? own;
  const [shown, setShown] = useState(selected); // photo currently fully visible
  const stageRef = useRef<HTMLDivElement>(null);
  const originX = useRef(0.5);
  const cancel = useRef<(() => void) | null>(null);

  // Preload every color.
  useEffect(() => {
    options.forEach((o) => {
      const i = new Image();
      i.src = o.image;
    });
  }, [options]);

  // Animate from the shown photo to the selected one.
  useEffect(() => {
    const stage = stageRef.current;
    const next = options.find((o) => o.name === selected);
    if (!stage || !next || selected === shown) return;
    cancel.current?.();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(selected);
      return;
    }
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.setAttribute("aria-hidden", "true");
    const defs = document.createElementNS(NS, "defs");
    const mask = document.createElementNS(NS, "mask");
    mask.setAttribute("id", `${uid}-m`);
    mask.setAttribute("maskUnits", "userSpaceOnUse");
    mask.setAttribute("x", "0");
    mask.setAttribute("y", "0");
    mask.setAttribute("width", String(W));
    mask.setAttribute("height", String(H));
    const shape = document.createElementNS(NS, transition === "fill" ? "path" : "circle");
    shape.setAttribute("fill", "white");
    if (transition === "ripple") {
      const f = document.createElementNS(NS, "filter");
      f.setAttribute("id", `${uid}-goo`);
      f.setAttribute("x", "-30%");
      f.setAttribute("y", "-30%");
      f.setAttribute("width", "160%");
      f.setAttribute("height", "160%");
      f.innerHTML = `<feTurbulence type="fractalNoise" baseFrequency="${3 / Math.max(W, H)}" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="${Math.min(W, H) * 0.18}" xChannelSelector="R" yChannelSelector="G"/>`;
      defs.appendChild(f);
      shape.setAttribute("filter", `url(#${uid}-goo)`);
      shape.setAttribute("cx", String(originX.current * W));
      shape.setAttribute("cy", String(H));
    }
    mask.appendChild(shape);
    defs.appendChild(mask);
    svg.appendChild(defs);
    const img = document.createElementNS(NS, "image");
    img.setAttribute("href", next.image);
    img.setAttribute("width", String(W));
    img.setAttribute("height", String(H));
    img.setAttribute("preserveAspectRatio", "xMidYMid slice");
    img.setAttribute("mask", `url(#${uid}-m)`);
    svg.appendChild(img);
    stage.appendChild(svg);

    const amp = H * 0.035;
    const maxR = Math.hypot(Math.max(originX.current, 1 - originX.current) * W, H) * 1.25;
    const t0 = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      if (transition === "fill") {
        // A wavy liquid surface rising from the bottom; the waves calm down as it fills.
        const level = H + amp * 2 - e * (H + amp * 4);
        const a = amp * (1 - e * 0.7);
        const ph = now / 160;
        let d = `M 0 ${H + 1} L 0 ${level}`;
        const n = 24;
        for (let i = 1; i <= n; i++) {
          const x = (i / n) * W;
          d += ` L ${x} ${level + Math.sin((i / n) * Math.PI * 3 + ph) * a + Math.sin((i / n) * Math.PI * 7 - ph * 1.3) * a * 0.35}`;
        }
        d += ` L ${W} ${H + 1} Z`;
        shape.setAttribute("d", d);
      } else {
        shape.setAttribute("r", String(e * maxR));
      }
      if (t < 1) raf = requestAnimationFrame(frame);
      else done();
    };
    const done = () => {
      cancelAnimationFrame(raf);
      setShown(selected);
      // Remove the overlay after the base image has switched, so there's no flicker.
      requestAnimationFrame(() => requestAnimationFrame(() => svg.remove()));
      cancel.current = null;
    };
    cancel.current = done;
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected]);

  const current = options.find((o) => o.name === shown) ?? options[0];
  const pick = (name: string, el: HTMLElement) => {
    const stage = stageRef.current;
    if (stage) {
      const s = stage.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      originX.current = Math.min(1, Math.max(0, (r.left + r.width / 2 - s.left) / s.width));
    }
    if (value === undefined) setOwn(name);
    onChange?.(name);
  };

  return (
    <div className={`ab-sw ${className}`} style={style}>
      <style href="animbits-swatch-morph" precedence="animbits">
        {CSS}
      </style>
      <div ref={stageRef} className="ab-sw-stage" style={{ aspectRatio }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={current.image} alt={`${alt}, ${options.find((o) => o.name === selected)?.name ?? ""}`} />
      </div>
      <fieldset>
        <legend data-hidden={showLegend ? undefined : ""}>{legend}</legend>
        {options.map((o) => (
          <label key={o.name} title={o.name}>
            <input
              type="radio"
              name={uid}
              value={o.name}
              checked={o.name === selected}
              onChange={(e) => pick(o.name, e.currentTarget)}
              aria-label={o.name}
            />
            <span className="dot" style={{ background: o.color }} aria-hidden="true" />
          </label>
        ))}
        <span className="ab-sw-name" aria-hidden="true">{selected}</span>
      </fieldset>
    </div>
  );
}
