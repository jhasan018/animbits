"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MapMarker, MapView, type LatLng, type MapApi } from "./MapView";
import type { StyleSpecification } from "maplibre-gl";

type ContactMapProps = {
  /** Where you are. */
  position: LatLng;
  /** Business name shown on the card. */
  name: string;
  /** Address lines. */
  address?: ReactNode;
  /** Extra lines: opening hours, phone, email. */
  details?: ReactNode;
  zoom?: number;
  /** Fly in from further out the first time the map is seen. */
  intro?: boolean;
  /** Pin color. */
  color?: string;
  theme?: "light" | "dark";
  height?: number | string;
  /** Tile address; see MapView. */
  /** MapLibre style URL or object; see MapView. Defaults to OpenFreeMap. */
  mapStyle?: string | StyleSpecification;
  tileUrl?: string;
  attribution?: ReactNode;
  /** Labels, e.g. in Bangla. */
  labels?: { google?: string; osm?: string; directions?: string };
  className?: string;
  style?: CSSProperties;
};

/**
 * A "find us" map: a pin drops onto your place, with a card holding your name, address and hours,
 * and buttons to open it in Google Maps or OpenStreetMap, or get directions.
 */
export default function ContactMap({
  position,
  name,
  address,
  details,
  zoom = 16,
  intro = true,
  color = "#f2b705",
  theme = "light",
  height = 460,
  mapStyle,
  tileUrl,
  attribution,
  labels = {},
  className = "",
  style,
}: ContactMapProps) {
  const L = { google: "Google Maps", osm: "OpenStreetMap", directions: "Directions", ...labels };
  const mapRef = useRef<MapApi>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [landed, setLanded] = useState(!intro);
  const [lat, lng] = position;

  // The first time it's seen: start zoomed out over the city, then fly in and drop the pin.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || !intro) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return setLanded(true);
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        mapRef.current?.flyTo(position, zoom, { duration: 1800 });
        setTimeout(() => setLanded(true), 1500);
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intro, lat, lng, zoom]);

  const google = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  const dir = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${Math.round(zoom)}/${lat}/${lng}`;

  return (
    <div ref={wrapRef} className={className} data-ab-cm="" style={{ position: "relative", borderRadius: 16, overflow: "hidden", ["--ab-cm" as string]: color, ...style }}>
      <style href="animbits-contact-map" precedence="animbits">
        {`[data-ab-cm] .ab-cm-pin{position:relative;width:34px;height:46px;opacity:0;transform:translateY(-60px)}
[data-ab-cm] .ab-cm-pin[data-on]{animation:ab-cm-drop .7s cubic-bezier(.34,1.56,.64,1) forwards}
@keyframes ab-cm-drop{to{opacity:1;transform:none}}
[data-ab-cm] .ab-cm-pin svg{display:block;filter:drop-shadow(0 6px 8px rgba(0,0,0,.3))}
[data-ab-cm] .ab-cm-ring{position:absolute;left:50%;bottom:-6px;width:16px;height:6px;margin-left:-8px;border-radius:50%;background:rgba(0,0,0,.25)}
[data-ab-cm] .ab-cm-ring::before,[data-ab-cm] .ab-cm-ring::after{content:"";position:absolute;left:50%;top:50%;width:16px;height:16px;margin:-8px;border-radius:50%;border:2px solid var(--ab-cm);opacity:0;animation:ab-cm-pulse 2.2s ease-out infinite}
[data-ab-cm] .ab-cm-ring::after{animation-delay:1.1s}
@keyframes ab-cm-pulse{0%{transform:scale(.4);opacity:.9}100%{transform:scale(4.5);opacity:0}}
[data-ab-cm] .ab-cm-card{position:absolute;left:16px;bottom:28px;z-index:6;width:min(320px,calc(100% - 32px));background:#fff;color:#111;border-radius:14px;padding:18px;box-shadow:0 16px 40px rgba(0,0,0,.25);opacity:0;transform:translateY(16px);transition:opacity .5s ease .2s,transform .6s cubic-bezier(.22,1,.36,1) .2s;cursor:auto}
[data-ab-cm] .ab-cm-card[data-on]{opacity:1;transform:none}
[data-ab-cm] .ab-cm-card h3{margin:0;font-size:20px}
[data-ab-cm] .ab-cm-card address{font-style:normal;margin:8px 0 0;color:#444;line-height:1.5;font-size:14px}
[data-ab-cm] .ab-cm-card .ab-cm-more{margin-top:8px;color:#444;font-size:14px;line-height:1.5}
[data-ab-cm] .ab-cm-links{display:flex;flex-wrap:wrap;gap:6px;margin-top:14px}
[data-ab-cm] .ab-cm-links a{font-size:13px;font-weight:700;text-decoration:none;color:#111;background:#f1f1f1;padding:8px 12px;border-radius:99px}
[data-ab-cm] .ab-cm-links a:first-child{background:var(--ab-cm);color:#111}
[data-ab-cm] .ab-cm-links a:hover{background:#111;color:#fff}
@media (max-width:560px){[data-ab-cm] .ab-cm-card{position:relative;left:auto;bottom:auto;width:auto;border-radius:0;box-shadow:none}}
@media (prefers-reduced-motion:reduce){[data-ab-cm] .ab-cm-pin,[data-ab-cm] .ab-cm-pin[data-on]{animation:none;opacity:1;transform:none}[data-ab-cm] .ab-cm-ring::before,[data-ab-cm] .ab-cm-ring::after{animation:none}[data-ab-cm] .ab-cm-card{transition:none}}`}
      </style>
      <MapView
        ref={mapRef}
        center={position}
        zoom={intro ? Math.max(3, zoom - 5) : zoom}
        theme={theme}
        mapStyle={mapStyle} tileUrl={tileUrl}
        attribution={attribution}
        style={{ height }}
        label={`Map showing ${name}`}
      >
        <MapMarker position={position}>
          <div className="ab-cm-pin" data-on={landed ? "" : undefined} role="img" aria-label={name}>
            <svg viewBox="0 0 34 46" width="34" height="46" aria-hidden="true">
              <path d="M17 45C17 45 2 27.6 2 16.5 2 8 8.7 1.5 17 1.5S32 8 32 16.5C32 27.6 17 45 17 45Z" fill="var(--ab-cm)" stroke="#111" strokeWidth="2" />
              <circle cx="17" cy="16.5" r="5.5" fill="#111" />
            </svg>
            {landed ? <span className="ab-cm-ring" aria-hidden="true" /> : null}
          </div>
        </MapMarker>
      </MapView>
      <div className="ab-cm-card" data-on={landed ? "" : undefined} data-ab-map-ui="">
        <h3>{name}</h3>
        {address ? <address>{address}</address> : null}
        {details ? <div className="ab-cm-more">{details}</div> : null}
        <div className="ab-cm-links">
          <a href={dir} target="_blank" rel="noreferrer">{L.directions}</a>
          <a href={google} target="_blank" rel="noreferrer">{L.google}</a>
          <a href={osm} target="_blank" rel="noreferrer">{L.osm}</a>
        </div>
      </div>
    </div>
  );
}
