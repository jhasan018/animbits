"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { clusterPoints, MapMarker, MapView, type Bounds, type LatLng, type MapApi } from "./MapView";
import type { StyleSpecification } from "maplibre-gl";

export type Listing = {
  id: string;
  position: LatLng;
  /** A number is shown short on the pin (৳45L, ৳1.2Cr by default) and in full on the card. */
  price: number | string;
  title: string;
  /** e.g. "Apartment", "Plot", "Office". Used for the filter chips. */
  type?: string;
  image?: string;
  /** Short facts on the card, e.g. ["3 beds", "1,450 sq ft"]. */
  facts?: string[];
  address?: string;
  href?: string;
};

type PriceRange = { label: string; min?: number; max?: number };

type ListingsMapProps = {
  listings: Listing[];
  /** Price filter chips, e.g. [{ label: "Under ৳50L", max: 5000000 }]. */
  priceRanges?: PriceRange[];
  /** Short price for pins. */
  formatShort?: (n: number) => string;
  /** Full price for cards. */
  formatFull?: (n: number) => string;
  height?: number | string;
  color?: string;
  theme?: "light" | "dark";
  /** MapLibre style URL or object; see MapView. Defaults to OpenFreeMap. */
  mapStyle?: string | StyleSpecification;
  tileUrl?: string;
  attribution?: ReactNode;
  onSelect?: (l: Listing | null) => void;
  labels?: { all?: string; moveSearch?: string; results?: (n: number) => string; none?: string; view?: string };
  className?: string;
  style?: CSSProperties;
};

const shortBDT = (n: number) => (n >= 1e7 ? `৳${+(n / 1e7).toFixed(1)}Cr` : n >= 1e5 ? `৳${+(n / 1e5).toFixed(n >= 1e6 ? 0 : 1)}L` : `৳${n.toLocaleString("en-IN")}`);
const fullBDT = (n: number) => `৳${n.toLocaleString("en-IN")}`;
const inBounds = (p: LatLng, [[s, w], [n, e]]: Bounds) => p[0] >= s && p[0] <= n && p[1] >= w && p[1] <= e;

/**
 * Property or rental listings on a real map: price tags that group when zoomed out, type and price
 * filters, a list that can follow the map ("search as I move"), and a card for each listing.
 */
export default function ListingsMap({
  listings,
  priceRanges = [],
  formatShort = shortBDT,
  formatFull = fullBDT,
  height = 600,
  color = "#111111",
  theme = "light",
  mapStyle,
  tileUrl,
  attribution,
  onSelect,
  labels = {},
  className = "",
  style,
}: ListingsMapProps) {
  const L = {
    all: "All",
    moveSearch: "Search as I move the map",
    results: (n: number) => `${n} ${n === 1 ? "place" : "places"}`,
    none: "Nothing here with these filters. Zoom out or clear a filter.",
    view: "View",
    ...labels,
  };
  const mapRef = useRef<MapApi>(null);
  const [type, setType] = useState<string | null>(null);
  const [range, setRange] = useState<number | null>(null);
  const [follow, setFollow] = useState(true);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const cards = useRef(new Map<string, HTMLLIElement>());
  const selRef = useRef(onSelect);
  selRef.current = onSelect;

  const types = useMemo(() => Array.from(new Set(listings.map((l) => l.type).filter(Boolean))) as string[], [listings]);
  const filtered = useMemo(
    () =>
      listings.filter((l) => {
        if (type && l.type !== type) return false;
        if (range != null && typeof l.price === "number") {
          const r = priceRanges[range];
          if (r.min != null && l.price < r.min) return false;
          if (r.max != null && l.price > r.max) return false;
        }
        return true;
      }),
    [listings, type, range, priceRanges],
  );
  const inView = useMemo(() => (follow && bounds ? filtered.filter((l) => inBounds(l.position, bounds)) : filtered), [filtered, follow, bounds]);

  useEffect(() => {
    const t = setTimeout(() => filtered.length && mapRef.current?.fitBounds(filtered.map((l) => l.position), { padding: 60, maxZoom: 15, duration: 0 }), 40);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clusters = useMemo(
    () => clusterPoints(filtered.map((l) => ({ position: l.position, l })), mapRef.current, 58),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, tick],
  );

  const choose = (l: Listing | null) => {
    setSel(l?.id ?? null);
    selRef.current?.(l);
    if (l) cards.current.get(l.id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };
  const selected = listings.find((l) => l.id === sel) ?? null;
  const price = (p: number | string, short: boolean) => (typeof p === "number" ? (short ? formatShort(p) : formatFull(p)) : p);

  return (
    <div className={className} data-ab-lm="" style={{ ["--ab-lm" as string]: color, ...style }}>
      <style href="animbits-listings-map" precedence="animbits">
        {`[data-ab-lm]{display:grid;gap:12px}
[data-ab-lm] .ab-lm-filters{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
[data-ab-lm] .ab-lm-chip{font:inherit;font-size:13px;font-weight:600;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;border-radius:99px;padding:7px 13px;cursor:pointer}
[data-ab-lm] .ab-lm-chip[aria-pressed=true]{background:var(--ab-lm);border-color:var(--ab-lm);color:#fff}
[data-ab-lm] .ab-lm-sep{width:1px;height:22px;background:rgba(127,127,127,.35);margin:0 4px}
[data-ab-lm] .ab-lm-follow{margin-left:auto;display:inline-flex;gap:8px;align-items:center;font-size:13px;cursor:pointer}
[data-ab-lm] .ab-lm-body{display:grid;grid-template-columns:1fr minmax(280px,360px);gap:12px}
[data-ab-lm] .ab-lm-map{border-radius:16px;overflow:hidden}
[data-ab-lm] .ab-lm-list{list-style:none;margin:0;padding:0 4px 0 0;overflow:auto;display:grid;gap:10px;align-content:start}
[data-ab-lm] .ab-lm-count{font-size:13px;opacity:.7;margin:0 0 2px}
[data-ab-lm] .ab-lm-card{all:unset;box-sizing:border-box;display:grid;grid-template-columns:96px 1fr;gap:12px;width:100%;padding:8px;border-radius:14px;border:1px solid rgba(127,127,127,.25);cursor:pointer;transition:border-color .2s,transform .3s cubic-bezier(.22,1,.36,1)}
[data-ab-lm] .ab-lm-card[data-hot],[data-ab-lm] .ab-lm-card[aria-pressed=true]{border-color:currentColor;transform:translateX(-3px)}
[data-ab-lm] .ab-lm-card:focus-visible{outline:2px solid currentColor}
[data-ab-lm] .ab-lm-card img,[data-ab-lm] .ab-lm-ph{width:96px;height:80px;object-fit:cover;border-radius:10px}
[data-ab-lm] .ab-lm-ph{display:grid;place-items:center;font:800 28px/1 system-ui,sans-serif;font-style:normal;background:color-mix(in srgb,currentColor 10%,transparent)}
[data-ab-lm] .ab-lm-card b{display:block;font-size:16px}
[data-ab-lm] .ab-lm-card span{display:block;font-size:13px;opacity:.75;margin-top:2px}
[data-ab-lm] .ab-lm-tag{display:block;white-space:nowrap;font:800 13px/1 system-ui,sans-serif;padding:7px 10px;border-radius:99px;background:#fff;color:#111;box-shadow:0 3px 10px rgba(0,0,0,.25);border:0;cursor:pointer;transition:transform .25s cubic-bezier(.34,1.56,.64,1),background .2s,color .2s;position:relative;margin-bottom:6px}
[data-ab-lm] .ab-lm-tag::after{content:"";position:absolute;left:50%;bottom:-5px;width:10px;height:10px;margin-left:-5px;background:inherit;transform:rotate(45deg);border-radius:0 0 3px 0;z-index:-1}
[data-ab-lm] .ab-lm-tag[data-hot]{background:var(--ab-lm);color:#fff;transform:scale(1.12)}
[data-ab-lm] .ab-lm-cluster{display:grid;place-items:center;min-width:40px;height:40px;padding:0 8px;border-radius:99px;background:var(--ab-lm);color:#fff;font:800 14px/1 system-ui,sans-serif;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.3);cursor:pointer}
[data-ab-lm] .ab-lm-pop{width:260px;background:#fff;color:#111;border-radius:14px;overflow:hidden;box-shadow:0 14px 36px rgba(0,0,0,.3);margin-bottom:44px;animation:ab-lm-in .35s cubic-bezier(.22,1,.36,1);cursor:auto;position:relative}
@keyframes ab-lm-in{from{opacity:0;transform:translateY(8px) scale(.97)}}
[data-ab-lm] .ab-lm-pop img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
[data-ab-lm] .ab-lm-pop div{padding:12px 14px}
[data-ab-lm] .ab-lm-pop b{display:block;font-size:18px}
[data-ab-lm] .ab-lm-pop p{margin:4px 0 0;font-size:13px;color:#555}
[data-ab-lm] .ab-lm-pop a{display:inline-block;margin-top:10px;font-size:13px;font-weight:700;color:#fff;background:#111;padding:8px 12px;border-radius:99px;text-decoration:none}
[data-ab-lm] .ab-lm-x{position:absolute;right:8px;top:8px;z-index:1;border:0;background:rgba(255,255,255,.9);border-radius:99px;width:26px;height:26px;cursor:pointer;color:#111}
@media (max-width:820px){[data-ab-lm] .ab-lm-body{grid-template-columns:1fr}[data-ab-lm] .ab-lm-list{max-height:none!important}[data-ab-lm] .ab-lm-follow{margin-left:0}}
@media (prefers-reduced-motion:reduce){[data-ab-lm] .ab-lm-tag,[data-ab-lm] .ab-lm-card{transition:none}[data-ab-lm] .ab-lm-pop{animation:none}}`}
      </style>
      <div className="ab-lm-filters">
        {types.length > 1 ? (
          <>
            <button type="button" className="ab-lm-chip" aria-pressed={type == null} onClick={() => setType(null)}>{L.all}</button>
            {types.map((t) => (
              <button key={t} type="button" className="ab-lm-chip" aria-pressed={type === t} onClick={() => setType(type === t ? null : t)}>{t}</button>
            ))}
          </>
        ) : null}
        {priceRanges.length ? <span className="ab-lm-sep" aria-hidden="true" /> : null}
        {priceRanges.map((r, i) => (
          <button key={r.label} type="button" className="ab-lm-chip" aria-pressed={range === i} onClick={() => setRange(range === i ? null : i)}>{r.label}</button>
        ))}
        <label className="ab-lm-follow">
          <input type="checkbox" checked={follow} onChange={(e) => setFollow(e.target.checked)} /> {L.moveSearch}
        </label>
      </div>
      <div className="ab-lm-body">
        <div className="ab-lm-map">
          <MapView
            ref={mapRef}
            center={listings[0]?.position ?? [23.78, 90.4]}
            zoom={12}
            theme={theme}
            mapStyle={mapStyle} tileUrl={tileUrl}
            attribution={attribution}
            style={{ height }}
            onMoveEnd={(v) => {
              setBounds(v.bounds);
              setTick((t) => t + 1);
            }}
            onClick={() => choose(null)}
            label="Listings map"
          >
            {clusters.map((c) =>
              c.items.length > 1 ? (
                <MapMarker key={`c${c.items.map((i) => i.l.id).join(",")}`} position={c.position} anchor="center">
                  <button type="button" className="ab-lm-cluster" aria-label={`${c.items.length} places. Zoom in`} onClick={() => mapRef.current?.fitBounds(c.items.map((i) => i.position), { padding: 90, maxZoom: 17 })}>
                    {c.items.length}
                  </button>
                </MapMarker>
              ) : (
                <MapMarker key={c.items[0].l.id} position={c.items[0].position} zIndex={hover === c.items[0].l.id || sel === c.items[0].l.id ? 4 : 1}>
                  <button
                    type="button"
                    className="ab-lm-tag"
                    data-hot={hover === c.items[0].l.id || sel === c.items[0].l.id ? "" : undefined}
                    aria-label={`${c.items[0].l.title}, ${price(c.items[0].l.price, false)}`}
                    onClick={() => choose(c.items[0].l)}
                    onMouseEnter={() => setHover(c.items[0].l.id)}
                    onMouseLeave={() => setHover(null)}
                  >
                    {price(c.items[0].l.price, true)}
                  </button>
                </MapMarker>
              ),
            )}
            {selected ? (
              <MapMarker position={selected.position} zIndex={10}>
                <div className="ab-lm-pop" role="dialog" aria-label={selected.title}>
                  <button type="button" className="ab-lm-x" aria-label="Close" onClick={() => choose(null)}>×</button>
                  {selected.image ? <img src={selected.image} alt="" /> : null}
                  <div>
                    <b>{price(selected.price, false)}</b>
                    <p>{selected.title}</p>
                    {selected.facts?.length ? <p>{selected.facts.join(" · ")}</p> : null}
                    {selected.address ? <p>{selected.address}</p> : null}
                    {selected.href ? <a href={selected.href}>{L.view}</a> : null}
                  </div>
                </div>
              </MapMarker>
            ) : null}
          </MapView>
        </div>
        <div style={{ display: "grid", alignContent: "start", gap: 8 }}>
          <p className="ab-lm-count" aria-live="polite">{L.results(inView.length)}</p>
          <ul className="ab-lm-list" style={{ maxHeight: height }}>
            {inView.map((l) => (
              <li key={l.id} ref={(el) => { if (el) cards.current.set(l.id, el); else cards.current.delete(l.id); }}>
                <button
                  type="button"
                  className="ab-lm-card"
                  aria-pressed={sel === l.id}
                  data-hot={hover === l.id ? "" : undefined}
                  onMouseEnter={() => setHover(l.id)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(l.id)}
                  onBlur={() => setHover(null)}
                  onClick={() => {
                    choose(l);
                    mapRef.current?.flyTo(l.position, Math.max(15, mapRef.current.getView().zoom));
                  }}
                >
                  {l.image ? <img src={l.image} alt="" loading="lazy" /> : <i className="ab-lm-ph" aria-hidden="true">{(l.type ?? l.title).slice(0, 1)}</i>}
                  <span style={{ opacity: 1, margin: 0 }}>
                    <b>{price(l.price, false)}</b>
                    <span>{l.title}</span>
                    {l.facts?.length ? <span>{l.facts.join(" · ")}</span> : null}
                  </span>
                </button>
              </li>
            ))}
            {!inView.length ? <li style={{ fontSize: 14, opacity: 0.7, padding: 12 }}>{L.none}</li> : null}
          </ul>
        </div>
      </div>
    </div>
  );
}
