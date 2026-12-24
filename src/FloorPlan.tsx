"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type PlanRoom = {
  id: string;
  name: string;
  /** e.g. "18 m²" or "14' × 16'". */
  size?: string;
  /** Outline in plan units (the viewBox's coordinates). */
  points: [number, number][];
  /** Photo shown in the panel. */
  image?: string;
  imageAlt?: string;
  note?: ReactNode;
};

type FloorPlanProps = {
  rooms: PlanRoom[];
  /** Coordinate box of the plan, e.g. "0 0 1000 700". */
  viewBox: string;
  /** Extra drawing on top of the rooms (doors, furniture, labels), in the same units. */
  children?: ReactNode;
  /** Wall thickness in plan units. */
  wall?: number;
  accent?: string;
  /** Show the side panel with the room's photo. */
  panel?: boolean;
  /** Title in the panel when nothing is chosen. */
  title?: ReactNode;
  summary?: ReactNode;
  onSelect?: (room: PlanRoom) => void;
  className?: string;
  style?: CSSProperties;
};

const centroid = (pts: [number, number][]) => {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    const f = x0 * y1 - x1 * y0;
    a += f;
    x += (x0 + x1) * f;
    y += (y0 + y1) * f;
  }
  a /= 2;
  return a ? [x / (6 * a), y / (6 * a)] : pts[0];
};

/**
 * An interactive floor plan. The walls draw themselves in when it scrolls into view; hovering, focusing or
 * tapping a room fills it, and the panel shows its name, size and photo.
 */
export default function FloorPlan({
  rooms,
  viewBox,
  children,
  wall = 10,
  accent = "#3b82f6",
  panel = true,
  title = "Choose a room",
  summary,
  onSelect,
  className = "",
  style,
}: FloorPlanProps) {
  const [hot, setHot] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const shown = rooms.find((r) => r.id === (hot ?? picked)) ?? null;
  const [, , vw] = viewBox.split(/\s+/).map(Number);
  const fs = vw / 46;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setDrawn(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setDrawn(true), io.disconnect()), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className} data-ab-plan="" data-panel={panel ? "" : undefined} data-drawn={drawn ? "" : undefined} style={{ ["--ab-plan" as string]: accent, ...style }}>
      <style href="animbits-floor-plan" precedence="animbits">
        {`[data-ab-plan]{display:grid;gap:clamp(16px,3vw,36px);align-items:center}
[data-ab-plan][data-panel]{grid-template-columns:minmax(0,1.6fr) minmax(240px,1fr)}
[data-ab-plan] svg{width:100%;height:auto;display:block;overflow:visible}
[data-ab-plan] .ab-plan-room{fill:rgba(127,127,127,.06);cursor:pointer;transition:fill .3s;outline:none}
[data-ab-plan] .ab-plan-room:focus-visible{fill:color-mix(in srgb,var(--ab-plan) 25%,transparent)}
[data-ab-plan] .ab-plan-room[data-on]{fill:color-mix(in srgb,var(--ab-plan) 38%,transparent)}
[data-ab-plan] .ab-plan-wall{fill:none;stroke:currentColor;stroke-linejoin:miter;stroke-dasharray:var(--len);stroke-dashoffset:var(--len);pointer-events:none}
[data-ab-plan][data-drawn] .ab-plan-wall{animation:ab-plan-draw 1.6s cubic-bezier(.65,0,.35,1) forwards;animation-delay:calc(var(--i) * 60ms)}
@keyframes ab-plan-draw{to{stroke-dashoffset:0}}
[data-ab-plan] .ab-plan-label{pointer-events:none;text-anchor:middle;fill:currentColor;opacity:0;transition:transform .35s cubic-bezier(.34,1.56,.64,1),opacity .4s;transform-box:fill-box;transform-origin:center}
[data-ab-plan][data-drawn] .ab-plan-label{opacity:.85;transition-delay:calc(.9s + var(--i) * 60ms),0s}
[data-ab-plan] .ab-plan-label[data-on]{transform:scale(1.12);opacity:1}
[data-ab-plan] .ab-plan-label tspan+tspan{opacity:.65}
[data-ab-plan] .ab-plan-extra{opacity:0;transition:opacity .8s 1.2s;pointer-events:none}
[data-ab-plan][data-drawn] .ab-plan-extra{opacity:.6}
[data-ab-plan] .ab-plan-panel{display:grid;gap:12px}
[data-ab-plan] .ab-plan-photo{position:relative;aspect-ratio:4/3;border-radius:14px;overflow:hidden;background:rgba(127,127,127,.12)}
[data-ab-plan] .ab-plan-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:ab-plan-in .5s ease}
@keyframes ab-plan-in{from{opacity:0;transform:scale(1.05)}}
[data-ab-plan] .ab-plan-panel h3{margin:0;font-size:clamp(20px,2.2vw,28px)}
[data-ab-plan] .ab-plan-panel p{margin:0;opacity:.75;font-size:15px}
[data-ab-plan] .ab-plan-list{display:flex;flex-wrap:wrap;gap:6px;list-style:none;margin:4px 0 0;padding:0}
[data-ab-plan] .ab-plan-list button{all:unset;font-size:13px;padding:6px 11px;border-radius:99px;border:1px solid rgba(127,127,127,.3);cursor:pointer;transition:background .2s,border-color .2s}
[data-ab-plan] .ab-plan-list button[aria-pressed=true],[data-ab-plan] .ab-plan-list button[data-on]{border-color:var(--ab-plan);background:color-mix(in srgb,var(--ab-plan) 18%,transparent)}
[data-ab-plan] .ab-plan-list button:focus-visible{outline:2px solid var(--ab-plan)}
@media (max-width:760px){[data-ab-plan][data-panel]{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){[data-ab-plan] .ab-plan-wall{stroke-dashoffset:0;animation:none!important}[data-ab-plan] .ab-plan-label,[data-ab-plan] .ab-plan-extra{transition:none}}`}
      </style>
      <svg viewBox={viewBox} role="img" aria-label={`Floor plan with ${rooms.length} rooms`} onPointerLeave={() => setHot(null)}>
        {rooms.map((r) => (
          <polygon
            key={r.id}
            className="ab-plan-room"
            points={r.points.map((p) => p.join(",")).join(" ")}
            data-on={shown?.id === r.id ? "" : undefined}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHot(r.id)}
            onClick={() => {
              setPicked(r.id);
              onSelect?.(r);
            }}
          />
        ))}
        <g className="ab-plan-extra">{children}</g>
        {rooms.map((r, i) => {
          const len = r.points.reduce((s, p, k) => s + Math.hypot(p[0] - r.points[(k + 1) % r.points.length][0], p[1] - r.points[(k + 1) % r.points.length][1]), 0);
          return <polygon key={r.id} className="ab-plan-wall" points={r.points.map((p) => p.join(",")).join(" ")} strokeWidth={wall} style={{ ["--len" as string]: len, ["--i" as string]: i }} />;
        })}
        {rooms.map((r, i) => {
          const [cx, cy] = centroid(r.points);
          return (
            <text key={r.id} className="ab-plan-label" x={cx} y={cy} fontSize={fs} data-on={shown?.id === r.id ? "" : undefined} style={{ ["--i" as string]: i }}>
              <tspan x={cx} fontWeight={600}>{r.name}</tspan>
              {r.size ? <tspan x={cx} dy={fs * 1.25} fontSize={fs * 0.8}>{r.size}</tspan> : null}
            </text>
          );
        })}
      </svg>
      {panel ? (
        <div className="ab-plan-panel">
          {shown?.image ? (
            <div className="ab-plan-photo">
              <img key={shown.id} src={shown.image} alt={shown.imageAlt ?? shown.name} />
            </div>
          ) : null}
          <div aria-live="polite">
            <h3>{shown ? shown.name : title}</h3>
            <p>{shown ? [shown.size, shown.note].filter(Boolean).map((x, k) => <span key={k}>{k ? " · " : ""}{x}</span>) : summary}</p>
          </div>
          <ul className="ab-plan-list">
            {rooms.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  aria-pressed={picked === r.id}
                  data-on={hot === r.id ? "" : undefined}
                  onFocus={() => setHot(r.id)}
                  onBlur={() => setHot(null)}
                  onPointerEnter={() => setHot(r.id)}
                  onPointerLeave={() => setHot(null)}
                  onClick={() => {
                    setPicked(r.id);
                    onSelect?.(r);
                  }}
                >
                  {r.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
