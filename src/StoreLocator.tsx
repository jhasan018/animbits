"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { clusterPoints, distanceMeters, MapMarker, MapView, type LatLng, type MapApi } from "./MapView";
import type { StyleSpecification } from "maplibre-gl";

export type Store = {
  id: string;
  name: string;
  position: LatLng;
  address?: string;
  phone?: string;
  hours?: string;
  /** Short labels, e.g. "Parking", "Open 24h". Also searched. */
  tags?: string[];
  href?: string;
};

type StoreLocatorProps = {
  stores: Store[];
  /** Height of the whole block. */
  height?: number | string;
  /** Pin color. */
  color?: string;
  theme?: "light" | "dark";
  /** MapLibre style URL or object; see MapView. Defaults to OpenFreeMap. */
  mapStyle?: string | StyleSpecification;
  tileUrl?: string;
  attribution?: ReactNode;
  onSelect?: (store: Store | null) => void;
  /** Labels, e.g. in Bangla. */
  labels?: {
    search?: string;
    nearMe?: string;
    locating?: string;
    noLocation?: string;
    results?: (n: number) => string;
    none?: string;
    directions?: string;
    call?: string;
    details?: string;
    km?: string;
    m?: string;
  };
  className?: string;
  style?: CSSProperties;
};

const fmtDist = (m: number, L: { km: string; m: string }) => (m < 1000 ? `${Math.round(m / 10) * 10} ${L.m}` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} ${L.km}`);

/**
 * A branch finder: a searchable list beside a map. Hovering a branch lights up its pin, choosing one flies
 * the map there with a card (directions, call), "Near me" sorts branches by distance, and nearby pins
 * group into a bubble when zoomed out. On phones the list sits under the map.
 */
export default function StoreLocator({
  stores,
  height = 560,
  color = "#f2b705",
  theme = "light",
  mapStyle,
  tileUrl,
  attribution,
  onSelect,
  labels = {},
  className = "",
  style,
}: StoreLocatorProps) {
  const L = {
    search: "Search by area or name",
    nearMe: "Near me",
    locating: "Finding you…",
    noLocation: "Couldn't get your location. Check that location is allowed for this site.",
    results: (n: number) => `${n} ${n === 1 ? "branch" : "branches"}`,
    none: "No branches match. Try another area.",
    directions: "Directions",
    call: "Call",
    details: "Details",
    km: "km",
    m: "m",
    ...labels,
  };
  const mapRef = useRef<MapApi>(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [me, setMe] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [err, setErr] = useState("");
  const [tick, setTick] = useState(0); // re-cluster after the map moves
  const listRefs = useRef(new Map<string, HTMLLIElement>());
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = stores.filter((st) => !s || `${st.name} ${st.address ?? ""} ${(st.tags ?? []).join(" ")}`.toLowerCase().includes(s));
    const withD = list.map((st) => ({ st, d: me ? distanceMeters(me, st.position) : null }));
    if (me) withD.sort((a, b) => (a.d ?? 0) - (b.d ?? 0));
    return withD;
  }, [stores, q, me]);

  // Fit all branches in view once the map is ready, and again when the search changes.
  useEffect(() => {
    const t = setTimeout(() => {
      const pts = shown.map((x) => x.st.position);
      if (pts.length) mapRef.current?.fitBounds(pts, { padding: 60, maxZoom: 15 });
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const clusters = useMemo(
    () => clusterPoints(shown.map((x) => ({ position: x.st.position, store: x.st })), mapRef.current, 46),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shown, tick],
  );

  const choose = (st: Store | null, fly = true) => {
    setSel(st?.id ?? null);
    selectRef.current?.(st);
    if (st && fly) mapRef.current?.flyTo(st.position, Math.max(15, mapRef.current.getView().zoom));
    if (st) listRefs.current.get(st.id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  const locate = () => {
    if (!navigator.geolocation) return setErr(L.noLocation);
    setLocating(true);
    setErr("");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const here: LatLng = [p.coords.latitude, p.coords.longitude];
        setMe(here);
        setLocating(false);
        // Show you and the nearest few branches.
        const near = [...stores].sort((a, b) => distanceMeters(here, a.position) - distanceMeters(here, b.position)).slice(0, 3);
        mapRef.current?.fitBounds([here, ...near.map((s) => s.position)], { padding: 70, maxZoom: 15 });
      },
      () => {
        setLocating(false);
        setErr(L.noLocation);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const selected = stores.find((s) => s.id === sel) ?? null;
  const center = stores[0]?.position ?? [23.78, 90.4];

  return (
    <div className={className} data-ab-sl="" style={{ ["--ab-sl" as string]: color, height, ...style }}>
      <style href="animbits-store-locator" precedence="animbits">
        {`[data-ab-sl]{display:grid;grid-template-columns:minmax(260px,340px) 1fr;border-radius:16px;overflow:hidden;background:#fff;color:#111;border:1px solid rgba(0,0,0,.08)}
[data-ab-sl] .ab-sl-side{display:flex;flex-direction:column;min-height:0;border-right:1px solid #eee}
[data-ab-sl] .ab-sl-tools{padding:14px;display:grid;gap:8px;border-bottom:1px solid #eee}
[data-ab-sl] .ab-sl-tools input{font:inherit;font-size:15px;padding:11px 12px;border-radius:10px;border:1px solid #ddd;background:#fafafa;color:#111;width:100%;box-sizing:border-box}
[data-ab-sl] .ab-sl-row{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;color:#666}
[data-ab-sl] .ab-sl-near{font:inherit;font-size:13px;font-weight:700;border:0;border-radius:99px;padding:7px 12px;background:#111;color:#fff;cursor:pointer;display:inline-flex;gap:6px;align-items:center}
[data-ab-sl] .ab-sl-err{color:#b91c1c;font-size:13px;margin:0}
[data-ab-sl] ul{list-style:none;margin:0;padding:6px;overflow:auto;flex:1}
[data-ab-sl] li button{all:unset;box-sizing:border-box;display:block;width:100%;padding:12px;border-radius:12px;cursor:pointer;transition:background .2s}
[data-ab-sl] li button:hover,[data-ab-sl] li button[data-hot]{background:#f5f3ee}
[data-ab-sl] li button[aria-pressed=true]{background:color-mix(in srgb,var(--ab-sl) 22%,white)}
[data-ab-sl] li button:focus-visible{outline:2px solid #111;outline-offset:-2px}
[data-ab-sl] li b{display:flex;justify-content:space-between;gap:8px;font-size:15px}
[data-ab-sl] li b span{font-weight:600;font-size:13px;color:#666;white-space:nowrap}
[data-ab-sl] li small{display:block;color:#555;font-size:13px;margin-top:3px;line-height:1.4}
[data-ab-sl] .ab-sl-tags{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
[data-ab-sl] .ab-sl-tags i{font-style:normal;font-size:11px;font-weight:700;background:#eee;border-radius:99px;padding:2px 7px}
[data-ab-sl] .ab-sl-none{padding:20px;color:#666;font-size:14px}
[data-ab-sl] .ab-sl-pin{display:block;width:30px;height:40px;transition:transform .3s cubic-bezier(.34,1.56,.64,1);transform-origin:50% 100%;cursor:pointer;background:none;border:0;padding:0}
[data-ab-sl] .ab-sl-pin[data-hot]{transform:scale(1.25)}
[data-ab-sl] .ab-sl-pin svg{display:block;filter:drop-shadow(0 4px 6px rgba(0,0,0,.3))}
[data-ab-sl] .ab-sl-cluster{display:grid;place-items:center;min-width:38px;height:38px;padding:0 6px;border-radius:99px;background:#111;color:#fff;font:700 14px/1 system-ui,sans-serif;border:3px solid var(--ab-sl);cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.3)}
[data-ab-sl] .ab-sl-me{width:16px;height:16px;border-radius:50%;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.25)}
[data-ab-sl] .ab-sl-card{width:250px;background:#fff;color:#111;border-radius:14px;padding:14px;box-shadow:0 12px 32px rgba(0,0,0,.25);margin-bottom:52px;animation:ab-sl-in .35s cubic-bezier(.22,1,.36,1);cursor:auto}
@keyframes ab-sl-in{from{opacity:0;transform:translateY(8px)}}
[data-ab-sl] .ab-sl-card h4{margin:0 22px 4px 0;font-size:16px}
[data-ab-sl] .ab-sl-card p{margin:2px 0;font-size:13px;color:#555;line-height:1.4}
[data-ab-sl] .ab-sl-card .ab-sl-x{position:absolute;right:8px;top:8px;border:0;background:#f1f1f1;border-radius:99px;width:24px;height:24px;cursor:pointer;color:#111}
[data-ab-sl] .ab-sl-acts{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
[data-ab-sl] .ab-sl-acts a{font-size:12px;font-weight:700;text-decoration:none;color:#111;background:#f1f1f1;padding:7px 11px;border-radius:99px}
[data-ab-sl] .ab-sl-acts a:first-child{background:var(--ab-sl)}
@media (max-width:760px){[data-ab-sl]{grid-template-columns:1fr;grid-template-rows:minmax(300px,55%) 1fr}[data-ab-sl] .ab-sl-side{order:2;border-right:0;border-top:1px solid #eee}}
@media (prefers-reduced-motion:reduce){[data-ab-sl] .ab-sl-pin,[data-ab-sl] .ab-sl-card{transition:none;animation:none}}`}
      </style>
      <div className="ab-sl-side">
        <div className="ab-sl-tools">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} aria-label={L.search} />
          <div className="ab-sl-row">
            <span aria-live="polite">{shown.length ? L.results(shown.length) : ""}</span>
            <button type="button" className="ab-sl-near" onClick={locate} disabled={locating}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></svg>
              {locating ? L.locating : L.nearMe}
            </button>
          </div>
          {err ? <p className="ab-sl-err" role="alert">{err}</p> : null}
        </div>
        <ul>
          {shown.map(({ st, d }) => (
            <li key={st.id} ref={(el) => { if (el) listRefs.current.set(st.id, el); else listRefs.current.delete(st.id); }}>
              <button
                type="button"
                aria-pressed={sel === st.id}
                data-hot={hover === st.id ? "" : undefined}
                onClick={() => choose(st)}
                onMouseEnter={() => setHover(st.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(st.id)}
                onBlur={() => setHover(null)}
              >
                <b>{st.name}{d != null ? <span>{fmtDist(d, L)}</span> : null}</b>
                {st.address ? <small>{st.address}</small> : null}
                {st.tags?.length ? <span className="ab-sl-tags">{st.tags.map((t) => <i key={t}>{t}</i>)}</span> : null}
              </button>
            </li>
          ))}
          {!shown.length ? <li className="ab-sl-none">{L.none}</li> : null}
        </ul>
      </div>
      <MapView
        ref={mapRef}
        center={center}
        zoom={12}
        theme={theme}
        mapStyle={mapStyle} tileUrl={tileUrl}
        attribution={attribution}
        style={{ height: "100%" }}
        onMoveEnd={() => setTick((t) => t + 1)}
        onClick={() => choose(null, false)}
        label="Branch map"
      >
        {clusters.map((c) =>
          c.items.length > 1 ? (
            <MapMarker key={`c${c.items.map((i) => i.store.id).join(",")}`} position={c.position} anchor="center">
              <button
                type="button"
                className="ab-sl-cluster"
                aria-label={`${c.items.length} branches here. Zoom in`}
                onClick={() => mapRef.current?.fitBounds(c.items.map((i) => i.position), { padding: 80, maxZoom: 16 })}
              >
                {c.items.length}
              </button>
            </MapMarker>
          ) : (
            <MapMarker key={c.items[0].store.id} position={c.items[0].position} zIndex={hover === c.items[0].store.id || sel === c.items[0].store.id ? 3 : 1}>
              <button
                type="button"
                className="ab-sl-pin"
                aria-label={c.items[0].store.name}
                data-hot={hover === c.items[0].store.id || sel === c.items[0].store.id ? "" : undefined}
                onClick={() => choose(c.items[0].store, false)}
                onMouseEnter={() => setHover(c.items[0].store.id)}
                onMouseLeave={() => setHover(null)}
              >
                <svg viewBox="0 0 30 40" width="30" height="40" aria-hidden="true">
                  <path d="M15 39C15 39 2 24 2 14.5 2 7.3 7.8 1.5 15 1.5S28 7.3 28 14.5C28 24 15 39 15 39Z" fill={sel === c.items[0].store.id ? "#111" : "var(--ab-sl)"} stroke="#111" strokeWidth="2" />
                  <circle cx="15" cy="14.5" r="4.5" fill={sel === c.items[0].store.id ? "var(--ab-sl)" : "#111"} />
                </svg>
              </button>
            </MapMarker>
          ),
        )}
        {me ? (
          <MapMarker position={me} anchor="center">
            <span className="ab-sl-me" role="img" aria-label="You are here" />
          </MapMarker>
        ) : null}
        {selected ? (
          <MapMarker position={selected.position} zIndex={10}>
            <div className="ab-sl-card" role="dialog" aria-label={selected.name} style={{ position: "relative" }}>
              <button type="button" className="ab-sl-x" aria-label="Close" onClick={() => choose(null, false)}>×</button>
              <h4>{selected.name}</h4>
              {selected.address ? <p>{selected.address}</p> : null}
              {selected.hours ? <p>{selected.hours}</p> : null}
              {me ? <p>{fmtDist(distanceMeters(me, selected.position), L)}</p> : null}
              <div className="ab-sl-acts">
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${selected.position[0]},${selected.position[1]}`} target="_blank" rel="noreferrer">{L.directions}</a>
                {selected.phone ? <a href={`tel:${selected.phone.replace(/\s/g, "")}`}>{L.call}</a> : null}
                {selected.href ? <a href={selected.href}>{L.details}</a> : null}
              </div>
            </div>
          </MapMarker>
        ) : null}
      </MapView>
    </div>
  );
}
