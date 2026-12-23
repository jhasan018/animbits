"use client";

import { useEffect, useId, useMemo, useRef, type CSSProperties, type ReactNode } from "react";

export type RouteStop = {
  id: string;
  label?: string;
  /** Position in map units (the map's viewBox)… */
  x?: number;
  y?: number;
  /** …or in degrees, with the map's `bounds`. */
  lon?: number;
  lat?: number;
  /** Which side of the dot the label goes. */
  labelSide?: "top" | "right" | "bottom" | "left";
};

export type Route = {
  /** Stop ids in order. Two or more. */
  stops: string[];
  color?: string;
  /** Shown in the list for screen readers, e.g. "N3, every 20 minutes". */
  name?: string;
  dashed?: boolean;
};

type RouteMapProps = {
  stops: RouteStop[];
  routes: Route[];
  /** Size of the map in map units. */
  width?: number;
  height?: number;
  /** [west, south, east, north] in degrees, when stops use lon/lat. */
  bounds?: [number, number, number, number];
  /** Your map drawing: SVG elements in the same units (rivers, roads, land). */
  map?: ReactNode;
  /** Or a map image covering the whole area. */
  mapImage?: string;
  /** How much each leg curves (0 = straight). */
  bend?: number;
  /** Time to draw each route, in ms. Routes draw one after another. */
  duration?: number;
  /** After drawing, send a small vehicle along each route, over and over. */
  travel?: boolean;
  lineWidth?: number;
  color?: string;
  stopColor?: string;
  labelColor?: string;
  fontSize?: number;
  /** Smallest label size on screen, in px; labels grow when the map is shown small (on phones). */
  minLabelSize?: number;
  /** Accessible name of the map. */
  title: string;
  className?: string;
  style?: CSSProperties;
};

/**
 * Routes that draw themselves between stops on a map when it scrolls into view.
 * Bring your own map as SVG elements or an image; place stops in map units or lon/lat.
 */
export default function RouteMap({
  stops,
  routes,
  width = 1000,
  height = 700,
  bounds,
  map,
  mapImage,
  bend = 0.18,
  duration = 1400,
  travel = true,
  lineWidth = 5,
  color = "#f2b705",
  stopColor = "#ffffff",
  labelColor = "currentColor",
  fontSize = 22,
  minLabelSize = 12,
  title,
  className = "",
  style,
}: RouteMapProps) {
  const uid = "ab-rm-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rootRef = useRef<SVGSVGElement>(null);

  // Stop positions in map units.
  const pos = useMemo(() => {
    const m = new Map<string, { x: number; y: number; s: RouteStop }>();
    for (const s of stops) {
      let x = s.x ?? 0;
      let y = s.y ?? 0;
      if (bounds && s.lon !== undefined && s.lat !== undefined) {
        const [w, so, e, n] = bounds;
        x = ((s.lon - w) / (e - w)) * width;
        y = ((n - s.lat) / (n - so)) * height;
      }
      m.set(s.id, { x, y, s });
    }
    return m;
  }, [stops, bounds, width, height]);

  // Each route as one path of gently curved legs; alternate the curve side so routes don't overlap exactly.
  const paths = useMemo(
    () =>
      routes.map((r, ri) => {
        const pts = r.stops.map((id) => pos.get(id)).filter(Boolean) as { x: number; y: number }[];
        if (pts.length < 2) return "";
        let d = `M ${pts[0].x} ${pts[0].y}`;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1];
          const b = pts[i];
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const side = (ri + i) % 2 ? 1 : -1;
          d += ` Q ${mx - dy * bend * side} ${my + dx * bend * side} ${b.x} ${b.y}`;
        }
        return d;
      }),
    [routes, pos, bend]
  );

  // Keep labels readable when the map is drawn small.
  useEffect(() => {
    const svg = rootRef.current;
    if (!svg) return;
    const fit = () => {
      const scale = svg.clientWidth / width || 1;
      const fs = Math.max(fontSize, minLabelSize / scale);
      svg.querySelectorAll<SVGTextElement>(`.${uid}-stop text`).forEach((t) => (t.style.fontSize = `${fs}px`));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(svg);
    return () => ro.disconnect();
  }, [uid, width, fontSize, minLabelSize, stops]);

  useEffect(() => {
    const svg = rootRef.current;
    if (!svg) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The visible line keeps its own style (solid or dashed); a solid copy in a mask does the drawing.
    const lines = Array.from(svg.querySelectorAll<SVGPathElement>(`.${uid}-draw`));
    const cars = Array.from(svg.querySelectorAll<SVGCircleElement>(`.${uid}-car`));
    const stopEls = Array.from(svg.querySelectorAll<SVGGElement>(`.${uid}-stop`));
    const lens = lines.map((l) => l.getTotalLength());
    // Distance along each route at which each of its stops is reached (nearest point on the path).
    const reachAt = routes.map((r, ri) => {
      const l = lines[ri];
      if (!l) return [] as number[];
      const N = 240;
      const samples = Array.from({ length: N + 1 }, (_, k) => {
        const len = (k / N) * lens[ri];
        const pt = l.getPointAtLength(len);
        return { len, x: pt.x, y: pt.y };
      });
      return r.stops.map((id) => {
        const p = pos.get(id);
        if (!p) return Infinity;
        let best = samples[0];
        let bd = Infinity;
        for (const sm of samples) {
          const d = (sm.x - p.x) ** 2 + (sm.y - p.y) ** 2;
          if (d < bd) (bd = d), (best = sm);
        }
        return best.len;
      });
    });
    const show = (id: string) => svg.querySelector(`.${uid}-stop[data-id="${CSS.escape(id)}"]`)?.setAttribute("data-on", "");

    if (reduced) {
      lines.forEach((l) => (l.style.strokeDashoffset = "0"));
      stopEls.forEach((s) => s.setAttribute("data-on", ""));
      return;
    }
    lines.forEach((l, i) => {
      l.style.strokeDasharray = `${lens[i]}`;
      l.style.strokeDashoffset = `${lens[i]}`;
    });
    let raf = 0;
    let visible = false;
    let started = 0;
    let carT0 = 0;
    const drawTotal = duration * routes.length * 0.65 + duration * 0.35;

    const frame = (now: number) => {
      const t = now - started;
      routes.forEach((r, ri) => {
        const begin = ri * duration * 0.65;
        const p = Math.min(1, Math.max(0, (t - begin) / duration));
        const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const drawn = lens[ri] * e;
        if (lines[ri]) lines[ri].style.strokeDashoffset = String(lens[ri] - drawn);
        // A stop lights up when this route's line reaches it (not before the route starts drawing).
        if (p > 0)
          reachAt[ri].forEach((at, k) => {
            if (drawn >= at - 0.5) show(r.stops[k]);
          });
      });
      // Vehicles loop along their routes once everything is drawn.
      if (travel && t > drawTotal) {
        if (!carT0) carT0 = now;
        const ct = (now - carT0) / 1000;
        cars.forEach((c, i) => {
          const L = lens[i];
          if (!L) return;
          const speed = 140; // map units per second
          const along = ((ct * speed + i * 97) % (L * 2));
          const d = along <= L ? along : 2 * L - along; // there and back
          const pt = lines[i].getPointAtLength(d);
          c.setAttribute("cx", String(pt.x));
          c.setAttribute("cy", String(pt.y));
          c.style.opacity = "1";
        });
      }
      if (visible && (t <= drawTotal || travel)) raf = requestAnimationFrame(frame);
      else raf = 0;
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting && !document.hidden;
        if (visible && !raf) {
          if (!started) started = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { threshold: 0.35 }
    );
    io.observe(svg);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [uid, paths, duration, travel, routes, pos]);

  const u = `.${uid}`;
  const css = `
${u}-stop{opacity:0;transition:opacity .35s}
${u}-stop[data-on]{opacity:1}
${u}-stop circle.ring{transform-box:fill-box;transform-origin:center}
${u}-stop[data-on] circle.ring{animation:${uid}-pulse 1.6s ease-out 1}
${u}-car{opacity:0;transition:opacity .3s}
@keyframes ${uid}-pulse{0%{transform:scale(1);opacity:.9}100%{transform:scale(3.2);opacity:0}}
@media (prefers-reduced-motion:reduce){${u}-stop{transition:none}${u}-stop circle.ring{animation:none}}
`;
  const used = new Set(routes.flatMap((r) => r.stops));
  const labelPos = (side: RouteStop["labelSide"]) => {
    const g = fontSize * 0.7;
    switch (side) {
      case "left":
        return { dx: -g, dy: fontSize * 0.35, anchor: "end" as const };
      case "top":
        return { dx: 0, dy: -g, anchor: "middle" as const };
      case "bottom":
        return { dx: 0, dy: g + fontSize * 0.7, anchor: "middle" as const };
      default:
        return { dx: g, dy: fontSize * 0.35, anchor: "start" as const };
    }
  };

  return (
    <figure className={className} style={{ margin: 0, position: "relative", ...style }}>
      <svg ref={rootRef} viewBox={`0 0 ${width} ${height}`} width="100%" role="img" aria-labelledby={`${uid}-t`} style={{ display: "block", overflow: "visible" }}>
        <title id={`${uid}-t`}>{title}</title>
        <style>{css}</style>
        <g aria-hidden="true">
          <clipPath id={`${uid}-clip`}>
            <rect width={width} height={height} />
          </clipPath>
          {/* The map stays inside its frame; routes and labels may overhang it. */}
          <g clipPath={`url(#${uid}-clip)`}>
            {mapImage ? <image href={mapImage} width={width} height={height} preserveAspectRatio="xMidYMid slice" /> : null}
            {map}
          </g>
          <defs>
            {paths.map((d, i) => (
              <mask key={i} id={`${uid}-m${i}`} maskUnits="userSpaceOnUse" x={-width} y={-height} width={width * 3} height={height * 3}>
                <path className={`${uid}-draw`} d={d} fill="none" stroke="#fff" strokeWidth={lineWidth * 2.5} strokeLinecap="round" strokeLinejoin="round" />
              </mask>
            ))}
          </defs>
          {paths.map((d, i) =>
            d ? (
              <path
                key={i}
                d={d}
                mask={`url(#${uid}-m${i})`}
                fill="none"
                stroke={routes[i].color ?? color}
                strokeWidth={lineWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={routes[i].dashed ? `${lineWidth * 0.1} ${lineWidth * 2.2}` : undefined}
              />
            ) : null
          )}
          {[...pos.entries()]
            .filter(([id]) => used.has(id))
            .map(([id, p]) => {
              const lp = labelPos(p.s.labelSide);
              return (
                <g key={id} className={`${uid}-stop`} data-id={id}>
                  <circle className="ring" cx={p.x} cy={p.y} r={lineWidth * 1.6} fill="none" stroke={stopColor} strokeWidth={2} />
                  <circle cx={p.x} cy={p.y} r={lineWidth * 1.6} fill={stopColor} stroke="#000" strokeOpacity={0.35} strokeWidth={1.5} />
                  {p.s.label ? (
                    <text x={p.x + lp.dx} y={p.y + lp.dy} textAnchor={lp.anchor} fontSize={fontSize} fontWeight={600} fill={labelColor} style={{ paintOrder: "stroke", stroke: "rgba(0,0,0,.55)", strokeWidth: 4 }}>
                      {p.s.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          {travel ? routes.map((r, i) => <circle key={i} className={`${uid}-car`} r={lineWidth * 1.3} fill={stopColor} stroke={r.color ?? color} strokeWidth={3} />) : null}
        </g>
      </svg>
      {/* The same routes as text, for screen readers. */}
      <ul style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", clipPath: "inset(50%)", margin: 0, padding: 0 }}>
        {routes.map((r, i) => (
          <li key={i}>
            {r.name ? `${r.name}: ` : ""}
            {r.stops.map((id) => pos.get(id)?.s.label ?? id).join(" to ")}
          </li>
        ))}
      </ul>
    </figure>
  );
}
