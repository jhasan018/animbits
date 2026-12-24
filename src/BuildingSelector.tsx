"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type BuildingFloor = {
  id: string;
  /** e.g. "Floor 9" or "Penthouse". */
  label: string;
  /** The floor's outline on the image, as [x, y] points in % of the image (0–100). */
  points: [number, number][];
  /** Apartments still for sale on this floor, and how many there are. */
  available?: number;
  total?: number;
  /** e.g. "From ৳3.4Cr". */
  price?: string;
  /** Any extra line for the card. */
  note?: ReactNode;
  href?: string;
};

type BuildingSelectorProps = {
  /** Elevation or render of the building. */
  image: string;
  alt: string;
  floors: BuildingFloor[];
  /** Highlight colour for open floors. */
  color?: string;
  /** Colour for floors with nothing left. */
  soldColor?: string;
  /** Show the floor list beside the image. */
  list?: boolean;
  /** Called when a floor is chosen (click, tap or Enter). */
  onSelect?: (floor: BuildingFloor) => void;
  labels?: {
    available?: (a: number, t?: number) => string;
    soldOut?: string;
    view?: string;
    floors?: string;
  };
  className?: string;
  style?: CSSProperties;
};

const centre = (pts: [number, number][]) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return { x: Math.max(...xs), y: (Math.min(...ys) + Math.max(...ys)) / 2, left: Math.min(...xs) };
};

/**
 * A building you can pick floors on. Hovering or focusing a floor lights it up on the image and shows how many
 * apartments are left and from what price; sold-out floors are greyed. Floors light up bottom to top when it
 * comes into view.
 */
export default function BuildingSelector({
  image,
  alt,
  floors,
  color = "#3b82f6",
  soldColor = "#9ca3af",
  list = true,
  onSelect,
  labels = {},
  className = "",
  style,
}: BuildingSelectorProps) {
  const L = {
    available: (a: number, t?: number) => (t ? `${a} of ${t} apartments available` : `${a} apartments available`),
    soldOut: "Sold out",
    view: "View floor",
    floors: "Floors",
    ...labels,
  };
  const [hot, setHot] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [intro, setIntro] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sold = (f: BuildingFloor) => f.available === 0;
  const shown = hot ?? picked;
  const active = floors.find((f) => f.id === shown) ?? null;

  // Light the floors up once, bottom to top, when the building comes into view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setIntro(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const choose = (f: BuildingFloor) => {
    if (sold(f)) return;
    setPicked(f.id);
    onSelect?.(f);
  };
  const ordered = [...floors].sort((a, b) => centre(a.points).y - centre(b.points).y); // top floor first
  const c = active ? centre(active.points) : null;
  const cardLeft = c ? (c.x > 70 ? undefined : `${c.x + 2}%`) : undefined;
  const cardRight = c && c.x > 70 ? `${100 - c.left + 2}%` : undefined;

  return (
    <div ref={rootRef} className={className} data-ab-bsel="" data-list={list ? "" : undefined} style={{ ["--ab-bsel" as string]: color, ["--ab-bsel-sold" as string]: soldColor, ...style }}>
      <style href="animbits-building-selector" precedence="animbits">
        {`[data-ab-bsel]{display:grid;gap:clamp(14px,2.5vw,32px);align-items:start}
[data-ab-bsel][data-list]{grid-template-columns:minmax(0,1fr) minmax(200px,260px)}
[data-ab-bsel] .ab-bsel-art{position:relative;border-radius:16px;overflow:hidden;line-height:0}
[data-ab-bsel] .ab-bsel-art>img{display:block;width:100%;height:auto}
[data-ab-bsel] svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
[data-ab-bsel] .ab-bsel-floor{fill:var(--ab-bsel);fill-opacity:0;stroke:#fff;stroke-opacity:0;stroke-width:1.5;vector-effect:non-scaling-stroke;cursor:pointer;transition:fill-opacity .25s,stroke-opacity .25s;outline:none}
[data-ab-bsel] .ab-bsel-floor[data-sold]{fill:var(--ab-bsel-sold);cursor:not-allowed}
[data-ab-bsel] .ab-bsel-floor[data-on]{fill-opacity:.48;stroke-opacity:.95}
[data-ab-bsel] .ab-bsel-floor[data-picked]{fill-opacity:.62;stroke-opacity:1}
[data-ab-bsel] .ab-bsel-floor[data-intro]{animation:ab-bsel-sweep 1.1s ease backwards;animation-delay:calc(var(--i) * 70ms)}
@keyframes ab-bsel-sweep{30%{fill-opacity:.45;stroke-opacity:.6}100%{fill-opacity:0;stroke-opacity:0}}
[data-ab-bsel] .ab-bsel-card{position:absolute;z-index:2;transform:translateY(-50%);min-width:200px;max-width:260px;padding:14px 16px;border-radius:14px;background:rgba(255,255,255,.96);color:#111;line-height:1.35;box-shadow:0 14px 40px rgba(0,0,0,.28);pointer-events:none;animation:ab-bsel-in .3s cubic-bezier(.22,1,.36,1)}
@keyframes ab-bsel-in{from{opacity:0;transform:translate(-8px,-50%)}}
[data-ab-bsel] .ab-bsel-card b{display:block;font-size:18px}
[data-ab-bsel] .ab-bsel-card span{display:block;font-size:13px;color:#555;margin-top:3px}
[data-ab-bsel] .ab-bsel-card strong{display:block;margin-top:8px;font-size:15px}
[data-ab-bsel] .ab-bsel-meter{height:4px;border-radius:4px;background:#e5e7eb;margin-top:8px;overflow:hidden}
[data-ab-bsel] .ab-bsel-meter i{display:block;height:100%;background:var(--ab-bsel);border-radius:4px;transform-origin:0 50%;animation:ab-bsel-grow .6s cubic-bezier(.22,1,.36,1)}
@keyframes ab-bsel-grow{from{transform:scaleX(0)}}
[data-ab-bsel] .ab-bsel-list{list-style:none;margin:0;padding:0;display:grid;gap:4px;max-height:100%;overflow:auto}
[data-ab-bsel] .ab-bsel-list h3{font-size:13px;margin:0 0 6px;opacity:.7;font-weight:600}
[data-ab-bsel] .ab-bsel-item{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;gap:10px;width:100%;padding:9px 12px;border-radius:10px;font-size:14px;cursor:pointer;border:1px solid transparent;transition:background .2s,border-color .2s}
[data-ab-bsel] .ab-bsel-item small{opacity:.65}
[data-ab-bsel] .ab-bsel-item[data-on]{background:rgba(127,127,127,.12);border-color:rgba(127,127,127,.3)}
[data-ab-bsel] .ab-bsel-item[aria-pressed=true]{border-color:var(--ab-bsel);background:color-mix(in srgb,var(--ab-bsel) 14%,transparent)}
[data-ab-bsel] .ab-bsel-item[aria-disabled=true]{opacity:.45;cursor:not-allowed;text-decoration:line-through}
[data-ab-bsel] .ab-bsel-item:focus-visible{outline:2px solid var(--ab-bsel);outline-offset:1px}
@media (max-width:760px){[data-ab-bsel][data-list]{grid-template-columns:1fr}[data-ab-bsel] .ab-bsel-list{grid-template-columns:repeat(auto-fill,minmax(130px,1fr))}[data-ab-bsel] .ab-bsel-card{min-width:170px}}
@media (prefers-reduced-motion:reduce){[data-ab-bsel] .ab-bsel-floor{transition:none}[data-ab-bsel] .ab-bsel-card,[data-ab-bsel] .ab-bsel-meter i{animation:none}}`}
      </style>
      <div className="ab-bsel-art">
        <img src={image} alt={alt} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" onPointerLeave={() => setHot(null)}>
          {floors.map((f, i) => (
            <polygon
              key={f.id}
              className="ab-bsel-floor"
              points={f.points.map((p) => p.join(",")).join(" ")}
              data-sold={sold(f) ? "" : undefined}
              data-on={shown === f.id ? "" : undefined}
              data-picked={picked === f.id ? "" : undefined}
              data-intro={intro ? "" : undefined}
              style={{ ["--i" as string]: floors.length - 1 - ordered.indexOf(f) }}
              onPointerEnter={() => setHot(f.id)}
              onClick={() => choose(f)}
            />
          ))}
        </svg>
        {active && c ? (
          <div className="ab-bsel-card" key={active.id} style={{ top: `${c.y}%`, left: cardLeft, right: cardRight }} role="status">
            <b>{active.label}</b>
            {sold(active) ? (
              <span>{L.soldOut}</span>
            ) : active.available != null ? (
              <>
                <span>{L.available(active.available, active.total)}</span>
                {active.total ? (
                  <div className="ab-bsel-meter">
                    <i style={{ width: `${(active.available / active.total) * 100}%` }} />
                  </div>
                ) : null}
              </>
            ) : null}
            {active.price && !sold(active) ? <strong>{active.price}</strong> : null}
            {active.note ? <span>{active.note}</span> : null}
          </div>
        ) : null}
      </div>
      {list ? (
        <div>
          <h3 className="ab-bsel-list" style={{ fontSize: 13, margin: "0 0 8px", opacity: 0.7, fontWeight: 600, display: "block" }}>{L.floors}</h3>
          <ul className="ab-bsel-list">
            {ordered.map((f) => (
              <li key={f.id}>
                {f.href && !sold(f) ? (
                  <a
                    className="ab-bsel-item"
                    href={f.href}
                    data-on={shown === f.id ? "" : undefined}
                    onPointerEnter={() => setHot(f.id)}
                    onPointerLeave={() => setHot(null)}
                    onFocus={() => setHot(f.id)}
                    onBlur={() => setHot(null)}
                    onClick={() => onSelect?.(f)}
                  >
                    {f.label}
                    <small>{f.available != null ? `${f.available}/${f.total ?? "–"}` : ""}</small>
                  </a>
                ) : (
                  <button
                    type="button"
                    className="ab-bsel-item"
                    aria-pressed={picked === f.id}
                    aria-disabled={sold(f) || undefined}
                    data-on={shown === f.id ? "" : undefined}
                    onPointerEnter={() => setHot(f.id)}
                    onPointerLeave={() => setHot(null)}
                    onFocus={() => setHot(f.id)}
                    onBlur={() => setHot(null)}
                    onClick={() => choose(f)}
                  >
                    {f.label}
                    <small>{sold(f) ? L.soldOut : f.available != null ? `${f.available}/${f.total ?? "–"}` : ""}</small>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
