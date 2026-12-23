"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MapMarker, MapPath, MapView, toWorld, type LatLng, type MapApi } from "./MapView";
import type { StyleSpecification } from "maplibre-gl";

type LiveTrackerProps = {
  /** The delivery route, from the shop to the customer. Get it from your routing service. */
  route: LatLng[];
  /** How far along the route the rider is, 0–1. Update it as positions arrive; the rider glides between updates. */
  progress: number;
  /** Order status steps, e.g. ["Order placed", "Packed", "On the way", "Delivered"]. */
  steps?: string[];
  /** Index of the current step. */
  step?: number;
  /** Big text, e.g. "12 min" or "Arriving now". */
  eta?: ReactNode;
  /** Small text under the ETA, e.g. the rider's name and bike. */
  detail?: ReactNode;
  /** Keep the rider in view as they move. */
  follow?: boolean;
  color?: string;
  height?: number | string;
  theme?: "light" | "dark";
  /** MapLibre style URL or object; see MapView. Defaults to OpenFreeMap. */
  mapStyle?: string | StyleSpecification;
  tileUrl?: string;
  attribution?: ReactNode;
  labels?: { eta?: string; from?: string; to?: string };
  className?: string;
  style?: CSSProperties;
};

/** Point and heading (degrees, 0 = east, clockwise on screen) at `t` (0–1) along the route. */
function along(route: LatLng[], t: number): { p: LatLng; heading: number } {
  const w = route.map(toWorld);
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < w.length; i++) {
    const d = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let left = Math.max(0, Math.min(1, t)) * total;
  for (let i = 1; i < w.length; i++) {
    if (left <= seg[i - 1] || i === w.length - 1) {
      const k = seg[i - 1] ? Math.min(1, left / seg[i - 1]) : 0;
      const a = route[i - 1], b = route[i];
      const heading = (Math.atan2(w[i][1] - w[i - 1][1], w[i][0] - w[i - 1][0]) * 180) / Math.PI;
      return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], heading };
    }
    left -= seg[i - 1];
  }
  return { p: route[route.length - 1], heading: 0 };
}

/**
 * Order tracking: a rider moves along the delivery route, the road behind turns solid, and a panel shows the
 * time left and the order's steps. Feed it progress from your server; it glides smoothly between updates.
 */
export default function LiveTracker({
  route,
  progress,
  steps = ["Order placed", "Packed", "On the way", "Delivered"],
  step = 2,
  eta,
  detail,
  follow = true,
  color = "#f2b705",
  height = 520,
  theme = "light",
  mapStyle,
  tileUrl,
  attribution,
  labels = {},
  className = "",
  style,
}: LiveTrackerProps) {
  const L = { eta: "Arriving in", from: "Shop", to: "You", ...labels };
  const mapRef = useRef<MapApi>(null);
  const [shown, setShown] = useState(progress);
  const shownRef = useRef(progress);

  // Glide from where the rider is drawn to the new progress.
  useEffect(() => {
    const from = shownRef.current, to = progress;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || Math.abs(to - from) < 1e-6) {
      shownRef.current = to;
      return setShown(to);
    }
    let raf = 0;
    const t0 = performance.now(), dur = 1100;
    const stepF = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      shownRef.current = from + (to - from) * t; // linear: riders move at a steady speed
      setShown(shownRef.current);
      if (t < 1) raf = requestAnimationFrame(stepF);
    };
    raf = requestAnimationFrame(stepF);
    return () => cancelAnimationFrame(raf);
  }, [progress]);

  // Fit the whole route once.
  useEffect(() => {
    const t = setTimeout(() => {
      const w = mapRef.current?.element()?.clientWidth ?? 0;
      // Leave room on the left for the status panel when it floats over the map.
      mapRef.current?.fitBounds(route, { padding: w > 560 ? [60, 60, 60, 320] : 50, maxZoom: 16, duration: 0 });
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.length]);

  const { p, heading } = along(route, shown);
  const passedPts = sliceTo(route, shown);
  const passed = new Set(passedPts.map((q) => route.indexOf(q)));

  // Follow: when the rider nears the edge, refit the map to the rider and the rest of the route.
  const lastFollow = useRef(0);
  useEffect(() => {
    if (!follow) return;
    const m = mapRef.current, el = m?.element();
    if (!m || !el || performance.now() - lastFollow.current < 1500) return;
    const [x, y] = m.project(p);
    const W = el.clientWidth, H = el.clientHeight, e = 40;
    if (x < e || x > W - e || y < e || y > H - e) {
      lastFollow.current = performance.now();
      const ahead = route.filter((_, i) => i > 0 && !passed.has(i));
      m.fitBounds([p, ...ahead], { padding: W > 560 ? [70, 70, 70, 320] : 60, maxZoom: Math.max(15, m.getView().zoom), duration: 900 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p[0], p[1], follow]);

  const done = route.length ? [...route.slice(0, 1), ...passedPts, p] : [];
  return (
    <div className={className} data-ab-lt="" style={{ ["--ab-lt" as string]: color, position: "relative", borderRadius: 16, overflow: "hidden", ...style }}>
      <style href="animbits-live-tracker" precedence="animbits">
        {`[data-ab-lt] .ab-lt-panel{position:absolute;left:12px;top:12px;z-index:6;width:min(280px,calc(100% - 24px));background:#fff;color:#111;border-radius:16px;padding:16px;box-shadow:0 12px 32px rgba(0,0,0,.22);cursor:auto}
[data-ab-lt] .ab-lt-panel small{display:block;font-size:12px;font-weight:700;color:#666}
[data-ab-lt] .ab-lt-eta{font-size:30px;font-weight:800;line-height:1.1;margin-top:2px}
[data-ab-lt] .ab-lt-detail{font-size:13px;color:#555;margin-top:4px}
[data-ab-lt] ol{list-style:none;margin:14px 0 0;padding:0;display:grid;gap:10px}
[data-ab-lt] li{display:grid;grid-template-columns:18px 1fr;gap:10px;align-items:center;font-size:14px;color:#999;position:relative}
[data-ab-lt] li i{width:14px;height:14px;border-radius:50%;border:2px solid #ccc;background:#fff;box-sizing:border-box;margin-left:2px}
[data-ab-lt] li[data-done]{color:#111}
[data-ab-lt] li[data-done] i{border-color:#111;background:#111}
[data-ab-lt] li[data-now]{color:#111;font-weight:700}
[data-ab-lt] li[data-now] i{border-color:var(--ab-lt);background:var(--ab-lt);box-shadow:0 0 0 5px color-mix(in srgb,var(--ab-lt) 30%,transparent);animation:ab-lt-pulse 1.6s ease-in-out infinite}
@keyframes ab-lt-pulse{50%{box-shadow:0 0 0 9px color-mix(in srgb,var(--ab-lt) 0%,transparent)}}
[data-ab-lt] li+li::before{content:"";position:absolute;left:8px;top:-10px;width:2px;height:10px;background:#ddd}
[data-ab-lt] li[data-done]+li::before{background:#111}
[data-ab-lt] .ab-lt-rider{width:40px;height:40px;border-radius:50%;background:#111;display:grid;place-items:center;box-shadow:0 0 0 4px var(--ab-lt),0 6px 14px rgba(0,0,0,.35)}
[data-ab-lt] .ab-lt-rider svg{transition:transform .4s ease}
[data-ab-lt] .ab-lt-end{display:grid;place-items:center;padding:6px 10px;border-radius:99px;font:800 12px/1 system-ui,sans-serif;background:#fff;color:#111;border:2px solid #111;box-shadow:0 4px 10px rgba(0,0,0,.25);margin-bottom:4px}
[data-ab-lt] .ab-lt-end[data-to]{background:#111;color:#fff;border-color:var(--ab-lt)}
@media (max-width:560px){[data-ab-lt] .ab-lt-panel{position:relative;left:auto;top:auto;width:auto;border-radius:0;box-shadow:none}}
@media (prefers-reduced-motion:reduce){[data-ab-lt] li[data-now] i{animation:none}[data-ab-lt] .ab-lt-rider svg{transition:none}}`}
      </style>
      <MapView ref={mapRef} center={route[0] ?? [23.78, 90.4]} zoom={14} theme={theme} mapStyle={mapStyle} tileUrl={tileUrl} attribution={attribution} style={{ height }} label="Delivery tracking map">
        <MapPath points={route} color="rgba(0,0,0,.35)" width={4} dashed />
        <MapPath points={done} color="#111" width={7} />
        <MapPath points={done} color={color} width={4} />
        {route.length ? (
          <>
            <MapMarker position={route[0]}><span className="ab-lt-end">{L.from}</span></MapMarker>
            <MapMarker position={route[route.length - 1]}><span className="ab-lt-end" data-to="">{L.to}</span></MapMarker>
            <MapMarker position={p} anchor="center" zIndex={5}>
              <span className="ab-lt-rider" role="img" aria-label="Rider">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: `rotate(${Math.abs(heading) > 90 ? 180 : 0}deg) scaleY(${Math.abs(heading) > 90 ? -1 : 1})` }} aria-hidden="true">
                  <circle cx="5.5" cy="17" r="3" />
                  <circle cx="18.5" cy="17" r="3" />
                  <path d="M5.5 17l4-7h5l4 7M9.5 10L8 7H6M14.5 10l2-4h2.5" />
                </svg>
              </span>
            </MapMarker>
          </>
        ) : null}
      </MapView>
      <div className="ab-lt-panel" data-ab-map-ui="">
        {eta ? (
          <>
            <small>{L.eta}</small>
            <div className="ab-lt-eta" aria-live="polite">{eta}</div>
          </>
        ) : null}
        {detail ? <div className="ab-lt-detail">{detail}</div> : null}
        <ol aria-label="Order status">
          {steps.map((s, i) => (
            <li key={s} data-done={i < step ? "" : undefined} data-now={i === step ? "" : undefined} aria-current={i === step ? "step" : undefined}>
              <i aria-hidden="true" />
              {s}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Route points passed by `t` (not including the current position). */
function sliceTo(route: LatLng[], t: number): LatLng[] {
  const w = route.map(toWorld);
  let total = 0;
  const acc = [0];
  for (let i = 1; i < w.length; i++) {
    total += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]);
    acc.push(total);
  }
  const at = t * total;
  return route.filter((_, i) => i > 0 && acc[i] <= at);
}
