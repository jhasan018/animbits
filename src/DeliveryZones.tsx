"use client";

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { MapMarker, MapPath, MapView, pointInPolygon, type LatLng, type MapApi } from "./MapView";
import type { StyleSpecification } from "maplibre-gl";

export type DeliveryZone = {
  id: string;
  name: string;
  /** The area's outline, as [lat, lng] points. */
  polygon: LatLng[];
  /** Delivery fee, e.g. "৳60" or a number formatted with `formatFee`. */
  fee: string | number;
  /** e.g. "Same day" or "1–2 days". */
  time?: string;
  color?: string;
};

/** Turns an address into a point. Return null when nothing is found. */
export type Geocoder = (query: string) => Promise<LatLng | null>;

type DeliveryZonesProps = {
  zones: DeliveryZone[];
  /** Fee and time outside every zone, or leave out to say you don't deliver there. */
  outside?: { fee: string | number; time?: string };
  /**
   * Address search. Defaults to OpenStreetMap's Nominatim (searches only when the form is sent, at most once
   * a second, results remembered), within `countryCodes`. Pass your own for busy sites, or `false` to hide search.
   */
  geocode?: Geocoder | false;
  /** Limit address search to these countries (ISO codes, e.g. ["bd"]). */
  countryCodes?: string[];
  formatFee?: (n: number) => string;
  height?: number | string;
  theme?: "light" | "dark";
  /** MapLibre style URL or object; see MapView. Defaults to OpenFreeMap. */
  mapStyle?: string | StyleSpecification;
  tileUrl?: string;
  attribution?: ReactNode;
  onCheck?: (result: { point: LatLng; zone: DeliveryZone | null }) => void;
  /** Labels, e.g. in Bangla. */
  labels?: {
    search?: string;
    check?: string;
    myLocation?: string;
    tapHint?: string;
    deliversTo?: string;
    fee?: string;
    outsideTitle?: string;
    noDelivery?: string;
    notFound?: string;
    noLocation?: string;
    searching?: string;
  };
  className?: string;
  style?: CSSProperties;
};

// Nominatim's usage policy: at most one request per second for the whole site, no autocomplete, cache results.
// https://operations.osmfoundation.org/policies/nominatim/
const nominatimCache = new Map<string, LatLng | null>();
let lastNominatim = 0;
function nominatim(countryCodes?: string[]): Geocoder {
  return async (query) => {
    const key = `${countryCodes?.join(",") ?? ""}|${query.trim().toLowerCase()}`;
    if (nominatimCache.has(key)) return nominatimCache.get(key)!;
    const wait = lastNominatim + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    lastNominatim = Date.now();
    const u = new URL("https://nominatim.openstreetmap.org/search");
    u.searchParams.set("format", "jsonv2");
    u.searchParams.set("limit", "1");
    u.searchParams.set("q", query);
    if (countryCodes?.length) u.searchParams.set("countrycodes", countryCodes.join(","));
    const res = await fetch(u.toString(), { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(`Search failed (${res.status})`);
    const data = (await res.json()) as { lat: string; lon: string }[];
    const hit: LatLng | null = data[0] ? [parseFloat(data[0].lat), parseFloat(data[0].lon)] : null;
    nominatimCache.set(key, hit);
    return hit;
  };
}

const PALETTE = ["#22c55e", "#f2b705", "#3b82f6", "#ef4444", "#a855f7", "#14b8a6"];

/**
 * Delivery areas on a map, each with its fee and time. Visitors tap the map, use their location, or search
 * an address to see which zone they're in and what delivery costs. Zones are also listed for screen readers
 * and keyboards.
 */
export default function DeliveryZones({
  zones,
  outside,
  geocode,
  countryCodes,
  formatFee = (n) => `৳${n}`,
  height = 520,
  theme = "light",
  mapStyle,
  tileUrl,
  attribution,
  onCheck,
  labels = {},
  className = "",
  style,
}: DeliveryZonesProps) {
  const L = {
    search: "Your address or area",
    check: "Check",
    myLocation: "Use my location",
    tapHint: "Or tap the map where you are",
    deliversTo: "We deliver here",
    fee: "Delivery",
    outsideTitle: "Outside our zones",
    noDelivery: "Sorry, we don't deliver here yet.",
    notFound: "Couldn't find that address. Try an area name, or tap the map.",
    noLocation: "Couldn't get your location. Check that location is allowed for this site.",
    searching: "Searching…",
    ...labels,
  };
  const mapRef = useRef<MapApi>(null);
  const [point, setPoint] = useState<LatLng | null>(null);
  const [zone, setZone] = useState<DeliveryZone | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [drop, setDrop] = useState(0);
  const checkRef = useRef(onCheck);
  checkRef.current = onCheck;
  const geo = geocode === false ? null : geocode ?? nominatim(countryCodes);
  const fee = (f: string | number) => (typeof f === "number" ? formatFee(f) : f);
  const color = (z: DeliveryZone, i: number) => z.color ?? PALETTE[i % PALETTE.length];

  useEffect(() => {
    const t = setTimeout(() => mapRef.current?.fitBounds(zones.flatMap((z) => z.polygon), { padding: 40, duration: 0 }), 30);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zones.length]);

  const check = (p: LatLng, fly = true) => {
    const z = zones.find((zz) => pointInPolygon(p, zz.polygon)) ?? null;
    setPoint(p);
    setZone(z);
    setMsg("");
    setDrop((d) => d + 1);
    checkRef.current?.({ point: p, zone: z });
    if (fly) mapRef.current?.flyTo(p, Math.max(14, mapRef.current.getView().zoom));
  };

  const search = async (e: FormEvent) => {
    e.preventDefault();
    if (!geo || !q.trim() || busy) return;
    setBusy(true);
    setMsg("");
    try {
      const p = await geo(q.trim());
      if (p) check(p);
      else setMsg(L.notFound);
    } catch {
      setMsg(L.notFound);
    } finally {
      setBusy(false);
    }
  };

  const locate = () => {
    if (!navigator.geolocation) return setMsg(L.noLocation);
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        check([pos.coords.latitude, pos.coords.longitude]);
      },
      () => {
        setBusy(false);
        setMsg(L.noLocation);
      },
      { timeout: 10000, maximumAge: 300000 },
    );
  };

  const resultColor = zone ? color(zone, zones.indexOf(zone)) : outside ? "#64748b" : "#ef4444";

  return (
    <div className={className} data-ab-dz="" style={{ ...style }}>
      <style href="animbits-delivery-zones" precedence="animbits">
        {`[data-ab-dz]{display:grid;gap:14px}
[data-ab-dz] .ab-dz-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
[data-ab-dz] form{display:flex;gap:8px;flex:1 1 320px}
[data-ab-dz] input{flex:1;font:inherit;font-size:15px;padding:11px 14px;border-radius:12px;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;min-width:0}
[data-ab-dz] .ab-dz-btn{font:inherit;font-size:14px;font-weight:700;border:0;border-radius:12px;padding:11px 16px;cursor:pointer;background:#f2b705;color:#111;white-space:nowrap}
[data-ab-dz] .ab-dz-btn.ab-dz-ghost{background:transparent;color:inherit;border:1px solid rgba(127,127,127,.4)}
[data-ab-dz] .ab-dz-btn:disabled{opacity:.6;cursor:wait}
[data-ab-dz] .ab-dz-hint{font-size:13px;opacity:.65;margin:0}
[data-ab-dz] .ab-dz-msg{font-size:14px;color:#ef4444;margin:0}
[data-ab-dz] .ab-dz-wrap{position:relative;border-radius:16px;overflow:hidden}
[data-ab-dz] .ab-dz-result{position:absolute;left:12px;top:12px;z-index:6;background:#fff;color:#111;border-radius:14px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,.22);min-width:220px;border-left:6px solid var(--c);animation:ab-dz-in .45s cubic-bezier(.22,1,.36,1)}
@keyframes ab-dz-in{from{opacity:0;transform:translateY(-8px)}}
[data-ab-dz] .ab-dz-result small{display:block;font-size:12px;font-weight:700;color:#666}
[data-ab-dz] .ab-dz-result b{display:block;font-size:18px;margin-top:2px}
[data-ab-dz] .ab-dz-result span{display:block;font-size:14px;margin-top:6px}
[data-ab-dz] .ab-dz-legend{display:flex;flex-wrap:wrap;gap:8px;list-style:none;margin:0;padding:0}
[data-ab-dz] .ab-dz-legend button{display:inline-flex;align-items:center;gap:8px;font:inherit;font-size:13px;font-weight:600;border:1px solid rgba(127,127,127,.35);background:transparent;color:inherit;border-radius:99px;padding:7px 12px;cursor:pointer}
[data-ab-dz] .ab-dz-legend button[data-on]{border-color:var(--c);box-shadow:inset 0 0 0 1px var(--c)}
[data-ab-dz] .ab-dz-legend i{width:10px;height:10px;border-radius:3px;background:var(--c)}
[data-ab-dz] .ab-dz-legend em{font-style:normal;opacity:.7}
[data-ab-dz] .ab-dz-pin{width:28px;height:38px;animation:ab-dz-drop .55s cubic-bezier(.34,1.56,.64,1)}
@keyframes ab-dz-drop{from{transform:translateY(-40px);opacity:0}}
[data-ab-dz] .ab-dz-pin svg{display:block;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}
@media (prefers-reduced-motion:reduce){[data-ab-dz] .ab-dz-pin,[data-ab-dz] .ab-dz-result{animation:none}}`}
      </style>
      <div className="ab-dz-bar">
        {geo ? (
          <form onSubmit={search} role="search">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={L.search} aria-label={L.search} enterKeyHint="search" />
            <button className="ab-dz-btn" type="submit" disabled={busy}>{busy ? L.searching : L.check}</button>
          </form>
        ) : null}
        <button type="button" className="ab-dz-btn ab-dz-ghost" onClick={locate} disabled={busy}>{L.myLocation}</button>
      </div>
      <p className="ab-dz-hint">{L.tapHint}</p>
      {msg ? <p className="ab-dz-msg" role="alert">{msg}</p> : null}
      <div className="ab-dz-wrap">
        <MapView
          ref={mapRef}
          center={zones[0]?.polygon[0] ?? [23.78, 90.4]}
          zoom={11}
          theme={theme}
          mapStyle={mapStyle} tileUrl={tileUrl}
          attribution={attribution}
          style={{ height }}
          onClick={(p) => check(p, false)}
          label="Delivery zones map"
        >
          {zones.map((z, i) => (
            <MapPath
              key={z.id}
              points={z.polygon}
              closed
              color={color(z, i)}
              width={hover === z.id || zone?.id === z.id ? 3.5 : 2}
              fillOpacity={hover === z.id || zone?.id === z.id ? 0.32 : 0.16}
              onHover={(o) => setHover(o ? z.id : null)}
              title={`${z.name}: ${fee(z.fee)}${z.time ? `, ${z.time}` : ""}`}
            />
          ))}
          {point ? (
            <MapMarker key={drop} position={point}>
              <div className="ab-dz-pin" role="img" aria-label="Checked location">
                <svg viewBox="0 0 28 38" width="28" height="38" aria-hidden="true">
                  <path d="M14 37C14 37 2 23 2 13.5 2 6.9 7.4 1.5 14 1.5S26 6.9 26 13.5C26 23 14 37 14 37Z" fill={resultColor} stroke="#111" strokeWidth="2" />
                  <circle cx="14" cy="13.5" r="4" fill="#fff" />
                </svg>
              </div>
            </MapMarker>
          ) : null}
        </MapView>
        {point ? (
          <div className="ab-dz-result" role="status" aria-live="polite" style={{ ["--c" as string]: resultColor }} data-ab-map-ui="" key={drop}>
            {zone ? (
              <>
                <small>{L.deliversTo}</small>
                <b>{zone.name}</b>
                <span>{L.fee}: <strong>{fee(zone.fee)}</strong>{zone.time ? ` · ${zone.time}` : ""}</span>
              </>
            ) : outside ? (
              <>
                <small>{L.outsideTitle}</small>
                <span>{L.fee}: <strong>{fee(outside.fee)}</strong>{outside.time ? ` · ${outside.time}` : ""}</span>
              </>
            ) : (
              <>
                <small>{L.outsideTitle}</small>
                <span>{L.noDelivery}</span>
              </>
            )}
          </div>
        ) : null}
      </div>
      <ul className="ab-dz-legend" aria-label="Delivery zones">
        {zones.map((z, i) => (
          <li key={z.id}>
            <button
              type="button"
              data-on={hover === z.id || zone?.id === z.id ? "" : undefined}
              style={{ ["--c" as string]: color(z, i) }}
              onMouseEnter={() => setHover(z.id)}
              onMouseLeave={() => setHover(null)}
              onClick={() => mapRef.current?.fitBounds(z.polygon, { padding: 50 })}
            >
              <i aria-hidden="true" />
              {z.name} <em>{fee(z.fee)}{z.time ? ` · ${z.time}` : ""}</em>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
