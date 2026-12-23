"use client";

import {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { GeoJSONSource, Map as MlMap, Marker as MlMarker, StyleSpecification } from "maplibre-gl";

// ---------------------------------------------------------------------------
// Web Mercator helpers. "World" coordinates are 0..1 across and down the map.
// Points are [lat, lng] everywhere in animbits (MapLibre itself uses [lng, lat]).
// ---------------------------------------------------------------------------

export type LatLng = [lat: number, lng: number];
export type Bounds = [southWest: LatLng, northEast: LatLng];

const MAX_LAT = 85.05112878;

export function toWorld([lat, lng]: LatLng): [number, number] {
  const la = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat)) * (Math.PI / 180);
  return [(lng + 180) / 360, (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2];
}
export function fromWorld([x, y]: [number, number]): LatLng {
  const lng = x * 360 - 180;
  const n = Math.PI - 2 * Math.PI * y;
  return [(180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), lng];
}
/** Distance between two points in metres (haversine). */
export function distanceMeters(a: LatLng, b: LatLng): number {
  const R = 6371008.8, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
/** True if the point is inside the polygon (ring of [lat, lng], first point need not repeat). */
export function pointInPolygon(p: LatLng, ring: LatLng[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [yi, xi] = ring[i], [yj, xj] = ring[j];
    if (yi > p[0] !== yj > p[0] && p[1] < ((xj - xi) * (p[0] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** Bounding box of a set of points. */
export function boundsOf(points: LatLng[]): Bounds {
  let s = 90, w = 180, n = -90, e = -180;
  for (const [la, ln] of points) {
    s = Math.min(s, la);
    n = Math.max(n, la);
    w = Math.min(w, ln);
    e = Math.max(e, ln);
  }
  return [[s, w], [n, e]];
}


const ll = (p: LatLng): [number, number] => [p[1], p[0]];

// ---------------------------------------------------------------------------
// Loading MapLibre. It's an optional dependency (npm i maplibre-gl) and is only
// downloaded when a map is about to scroll into view.
// ---------------------------------------------------------------------------

type ML = typeof import("maplibre-gl");
let libPromise: Promise<ML> | null = null;
let workerSet = false;

function loadMapLibre(workerUrl?: string): Promise<ML> {
  libPromise ??= import("maplibre-gl").then((m) => ((m as unknown as { default?: ML }).default ?? m) as ML);
  return libPromise.then((lib) => {
    if (!workerSet) {
      workerSet = true;
      // MapLibre looks for its worker next to its own file, which bundlers don't copy. Point it at the
      // matching version on jsDelivr, or at your own copy of dist/maplibre-gl-worker.mjs.
      lib.setWorkerUrl(workerUrl ?? `https://cdn.jsdelivr.net/npm/maplibre-gl@${lib.getVersion()}/dist/maplibre-gl-worker.mjs`);
    }
    return lib;
  });
}

/** OpenFreeMap's free styles: no key, no limits, commercial use allowed. */
export const OPENFREEMAP = {
  liberty: "https://tiles.openfreemap.org/styles/liberty",
  bright: "https://tiles.openfreemap.org/styles/bright",
  positron: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
  fiord: "https://tiles.openfreemap.org/styles/fiord",
} as const;

function rasterStyle(url: string, subdomains: string[], dark: boolean): StyleSpecification {
  const r = typeof window !== "undefined" && window.devicePixelRatio > 1 ? "@2x" : "";
  const tiles = (url.includes("{s}") ? subdomains : [""]).map((s) => url.replace("{s}", s).replace("{r}", r));
  return {
    version: 8,
    sources: { base: { type: "raster", tiles, tileSize: 256, maxzoom: 19 } },
    layers: [
      {
        id: "base",
        type: "raster",
        source: "base",
        paint: dark ? { "raster-saturation": -0.7, "raster-brightness-max": 0.42, "raster-contrast": 0.1 } : {},
      },
    ],
  };
}

// ---------------------------------------------------------------------------
// The map context: overlays reach the map through it.
// ---------------------------------------------------------------------------

export type MapApi = {
  /** Screen position (px, relative to the map) of a point. */
  project: (p: LatLng) => [number, number];
  /** The point under a screen position. */
  unproject: (x: number, y: number) => LatLng;
  /** Fly smoothly to a place. */
  flyTo: (center: LatLng, zoom?: number, opts?: { duration?: number }) => void;
  /** Fit the given bounds (or points) in view, with padding in px (top, right, bottom, left). */
  fitBounds: (b: Bounds | LatLng[], opts?: { padding?: number | [number, number, number, number]; maxZoom?: number; duration?: number }) => void;
  /** The current centre, zoom, and visible bounds. */
  getView: () => { center: LatLng; zoom: number; bounds: Bounds };
  /** Called every time the view changes (each frame while moving). Returns an unsubscribe function. */
  subscribe: (fn: () => void) => () => void;
  /** The map's outer element. */
  element: () => HTMLDivElement | null;
  /** The MapLibre map itself, once it has loaded, for anything animbits doesn't cover. */
  maplibre: () => MlMap | null;
};

type Instance = { map: MlMap | null; lib: ML | null; styleKey: number; clickable: Set<string> };

const MapContext = createContext<MapApi | null>(null);
const InstanceContext = createContext<Instance>({ map: null, lib: null, styleKey: 0, clickable: new Set() });

/** Use inside <MapView> children to reach the map (project points, fly, listen to moves). */
export function useMap(): MapApi {
  const m = useContext(MapContext);
  if (!m) throw new Error("useMap must be used inside <MapView>");
  return m;
}

// ---------------------------------------------------------------------------
// MapView
// ---------------------------------------------------------------------------

type MapViewProps = {
  center: LatLng;
  /** MapLibre zoom: 0 is the whole world, about 12 a city, 15 a neighbourhood, 17 a street. */
  zoom?: number;
  minZoom?: number;
  maxZoom?: number;
  /**
   * The map's look: a MapLibre style URL or style object. Defaults to OpenFreeMap's free "liberty" style
   * (and "dark" when theme is "dark"). OPENFREEMAP lists the others.
   */
  mapStyle?: string | StyleSpecification;
  /** Use raster tiles instead of a vector style: an address with {z}, {x}, {y} (and optional {s}, {r}). */
  tileUrl?: string;
  subdomains?: string[];
  /** Credit line shown on the map. Add your provider's credit here when you change the style. */
  attribution?: ReactNode;
  /** Picks the default light or dark OpenFreeMap style. */
  theme?: "light" | "dark";
  /**
   * "cooperative" (default): the page keeps scrolling; zoom with Ctrl/⌘ + scroll, and on phones move the
   * map with two fingers. "greedy": the map takes every drag and scroll, for full-screen maps.
   */
  gestures?: "cooperative" | "greedy";
  /** Allow rotating and tilting the map (right-drag, two-finger twist). Off by default. */
  rotate?: boolean;
  /** Starting tilt in degrees (0–60), e.g. 50 to see buildings in 3D on styles that have them. */
  pitch?: number;
  /** Starting rotation in degrees. */
  bearing?: number;
  /** Show + / − buttons. */
  controls?: boolean;
  /** Where to load MapLibre's worker from. Defaults to jsDelivr; copy node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs to /public to host it yourself. */
  workerUrl?: string;
  className?: string;
  style?: CSSProperties;
  /** Markers, paths and anything else; use useMap() inside to place things. */
  children?: ReactNode;
  /** Called when the map stops moving (and once when it first loads). */
  onMoveEnd?: (view: { center: LatLng; zoom: number; bounds: Bounds }) => void;
  /** Called with the point when the map is clicked (not dragged, not on a marker). */
  onClick?: (p: LatLng) => void;
  /** Accessible name of the map. */
  label?: string;
  /** Labels for the controls and hints, e.g. in Bangla. */
  labels?: { zoomIn?: string; zoomOut?: string; wheelHint?: string; wheelHintMac?: string; touchHint?: string; failed?: string };
};

const CREDIT_OFM = (
  <>
    <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> ©{" "}
    <a href="https://www.openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> Data from{" "}
    <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>
  </>
);
const CREDIT_OSM = (
  <>
    © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors
  </>
);

/**
 * An interactive map drawn by MapLibre GL JS, on OpenFreeMap's free vector maps by default. Drag, pinch,
 * double-click or use the keyboard to move. Put MapMarker and MapPath inside it.
 */
export const MapView = forwardRef<MapApi, MapViewProps>(function MapView(
  {
    center,
    zoom = 12,
    minZoom = 1,
    maxZoom = 19,
    mapStyle,
    tileUrl,
    subdomains = ["a", "b", "c"],
    attribution,
    theme = "light",
    gestures = "cooperative",
    rotate = false,
    pitch = 0,
    bearing = 0,
    controls = true,
    workerUrl,
    className = "",
    style,
    children,
    onMoveEnd,
    onClick,
    label = "Map",
    labels = {},
  },
  ref,
) {
  const L = {
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    wheelHint: "Use Ctrl + scroll to zoom the map",
    wheelHintMac: "Use ⌘ + scroll to zoom the map",
    touchHint: "Use two fingers to move the map",
    failed: "The map couldn't load in this browser.",
    ...labels,
  };
  const rootRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const listeners = useRef(new Set<() => void>());
  const pending = useRef<((m: MlMap) => void) | null>(null);
  const clickable = useRef(new Set<string>());
  const [inst, setInst] = useState<Instance>({ map: null, lib: null, styleKey: 0, clickable: clickable.current });
  const [failed, setFailed] = useState(false);
  const cb = useRef({ onMoveEnd, onClick });
  cb.current = { onMoveEnd, onClick };
  const init = useRef({ center, zoom });

  const styleInput: string | StyleSpecification = tileUrl
    ? rasterStyle(tileUrl, subdomains, theme === "dark")
    : mapStyle ?? (theme === "dark" ? OPENFREEMAP.dark : OPENFREEMAP.liberty);
  const styleKeyStr = typeof styleInput === "string" ? styleInput : JSON.stringify(styleInput);

  const api = useMemo<MapApi>(() => {
    const getView = () => {
      const m = mapRef.current;
      if (!m) {
        const c = init.current.center, d = 0.02 * Math.pow(2, 12 - init.current.zoom);
        return { center: c, zoom: init.current.zoom, bounds: [[c[0] - d, c[1] - d], [c[0] + d, c[1] + d]] as Bounds };
      }
      const c = m.getCenter(), b = m.getBounds();
      return { center: [c.lat, c.lng] as LatLng, zoom: m.getZoom(), bounds: [[b.getSouth(), b.getWest()], [b.getNorth(), b.getEast()]] as Bounds };
    };
    const whenReady = (fn: (m: MlMap) => void) => {
      if (mapRef.current) fn(mapRef.current);
      else pending.current = fn; // the latest request wins, as if it ran instantly
    };
    return {
      project: (p) => {
        const m = mapRef.current;
        if (m) {
          const q = m.project(ll(p));
          return [q.x, q.y];
        }
        // Before MapLibre loads: the same Mercator maths, from the starting view (512 px tiles).
        const el = rootRef.current, s = 512 * Math.pow(2, init.current.zoom);
        const [cx, cy] = toWorld(init.current.center), [x, y] = toWorld(p);
        return [(x - cx) * s + (el?.clientWidth ?? 0) / 2, (y - cy) * s + (el?.clientHeight ?? 0) / 2];
      },
      unproject: (x, y) => {
        const m = mapRef.current;
        if (m) {
          const q = m.unproject([x, y]);
          return [q.lat, q.lng];
        }
        const el = rootRef.current, s = 512 * Math.pow(2, init.current.zoom);
        const [cx, cy] = toWorld(init.current.center);
        return fromWorld([cx + (x - (el?.clientWidth ?? 0) / 2) / s, cy + (y - (el?.clientHeight ?? 0) / 2) / s]);
      },
      flyTo: (c, z, o) =>
        whenReady((m) => {
          const ready = mapRef.current === m && m.loaded();
          m.flyTo({ center: ll(c), zoom: z ?? m.getZoom(), duration: ready ? o?.duration ?? 1600 : 0, curve: 1.5 });
        }),
      fitBounds: (b, o = {}) =>
        whenReady((m) => {
          const [sw, ne] = boundsOf(b as LatLng[]);
          const p = o.padding ?? 40;
          const [top, right, bottom, left] = typeof p === "number" ? [p, p, p, p] : p;
          // Shrink padding that wouldn't leave room for the map itself.
          const W = m.getContainer().clientWidth, H = m.getContainer().clientHeight;
          const kx = Math.min(1, (W * 0.8) / Math.max(1, left + right)), ky = Math.min(1, (H * 0.8) / Math.max(1, top + bottom));
          m.fitBounds([ll(sw), ll(ne)], {
            padding: { top: top * ky, right: right * kx, bottom: bottom * ky, left: left * kx },
            maxZoom: o.maxZoom ?? 16,
            duration: m.loaded() ? o.duration ?? 1200 : 0,
          });
        }),
      getView,
      subscribe: (fn) => {
        listeners.current.add(fn);
        return () => void listeners.current.delete(fn);
      },
      element: () => rootRef.current,
      maplibre: () => mapRef.current,
    };
  }, []);
  useImperativeHandle(ref, () => api, [api]);

  // Load MapLibre when the map nears the screen, then build the map.
  useEffect(() => {
    const root = rootRef.current, box = boxRef.current;
    if (!root || !box) return;
    let alive = true, map: MlMap | null = null;
    const start = () => {
      loadMapLibre(workerUrl)
        .then((lib) => {
          if (!alive) return;
          const mac = /Mac|iPhone|iPad/.test(navigator.platform);
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          try {
            map = new lib.Map({
              container: box,
              style: styleInput,
              center: ll(init.current.center),
              zoom: init.current.zoom,
              minZoom,
              maxZoom,
              pitch,
              bearing,
              maxPitch: 70,
              attributionControl: false,
              cooperativeGestures: gestures === "cooperative",
              dragRotate: rotate,
              pitchWithRotate: rotate,
              touchPitch: rotate,
              fadeDuration: reduced ? 0 : 300,
              pixelRatio: Math.min(2, window.devicePixelRatio || 1),
              locale: {
                "CooperativeGesturesHandler.WindowsHelpText": L.wheelHint,
                "CooperativeGesturesHandler.MacHelpText": L.wheelHintMac,
                "CooperativeGesturesHandler.MobileHelpText": L.touchHint,
              },
            });
          } catch {
            setFailed(true);
            return;
          }
          const m = map;
          if (!rotate) {
            m.touchZoomRotate.disableRotation();
            m.keyboard.disableRotation();
          }
          m.getCanvas().setAttribute("aria-label", label);
          const notify = () => listeners.current.forEach((fn) => fn());
          m.on("move", notify);
          m.on("resize", notify);
          m.on("moveend", () => cb.current.onMoveEnd?.(api.getView()));
          m.on("click", (e) => {
            // Clicks on markers and on clickable shapes are theirs, not the map's.
            if ((e.originalEvent.target as Element | null)?.closest?.(".maplibregl-marker")) return;
            const ids = Array.from(clickable.current).filter((id) => m.getLayer(id));
            if (ids.length && m.queryRenderedFeatures(e.point, { layers: ids }).length) return;
            cb.current.onClick?.([e.lngLat.lat, e.lngLat.lng]);
          });
          let first = true;
          m.on("style.load", () => {
            if (first) {
              first = false;
              mapRef.current = m;
              setInst({ map: m, lib, styleKey: 0, clickable: clickable.current });
              const p = pending.current;
              pending.current = null;
              p?.(m);
              notify();
              cb.current.onMoveEnd?.(api.getView());
            } else setInst((s) => ({ ...s, styleKey: s.styleKey + 1 }));
          });
          m.on("error", (e) => console.warn("[animbits/map-view]", e.error?.message ?? e));
        })
        .catch((err) => {
          console.error("[animbits/map-view] Couldn't load maplibre-gl. Install it with: npm i maplibre-gl", err);
          if (alive) setFailed(true);
        });
    };
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect();
          start();
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(root);
    return () => {
      alive = false;
      io.disconnect();
      mapRef.current = null;
      try {
        map?.remove();
      } catch {
        /* already gone */
      }
    };
    // The map is built once; style changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap the style (theme, mapStyle, tileUrl). Shapes put themselves back on "style.load".
  const lastStyle = useRef(styleKeyStr);
  useEffect(() => {
    if (lastStyle.current === styleKeyStr) return;
    lastStyle.current = styleKeyStr;
    inst.map?.setStyle(styleInput, { diff: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleKeyStr, inst.map]);

  const credit = attribution ? (
    <>
      {attribution}
      {!mapStyle ? <> · {tileUrl ? CREDIT_OSM : CREDIT_OFM}</> : null}
    </>
  ) : mapStyle ? (
    CREDIT_OSM
  ) : tileUrl ? (
    CREDIT_OSM
  ) : (
    CREDIT_OFM
  );

  return (
    <MapContext.Provider value={api}>
      <InstanceContext.Provider value={inst}>
        <div
          ref={rootRef}
          className={className}
          data-ab-map=""
          data-theme={theme}
          role="region"
          aria-label={label}
          aria-roledescription="map"
          style={{ position: "relative", overflow: "hidden", height: 420, ...style }}
        >
          <style href="animbits-map" precedence="animbits">
            {`[data-ab-map]{background:#e9e5dc;isolation:isolate}
[data-ab-map][data-theme=dark]{background:#1d2126}
[data-ab-map] .ab-map-box{position:absolute!important;inset:0}
[data-ab-map] .maplibregl-map{overflow:hidden;-webkit-tap-highlight-color:rgb(0 0 0/0);-webkit-touch-callout:none}
[data-ab-map] .maplibregl-canvas{position:absolute;left:0;top:0;outline:none}
[data-ab-map] .maplibregl-canvas:focus-visible{box-shadow:inset 0 0 0 3px #f2b705}
[data-ab-map] .maplibregl-canvas-container.maplibregl-interactive{cursor:grab}
[data-ab-map] .maplibregl-canvas-container.maplibregl-interactive:active{cursor:grabbing}
[data-ab-map] .maplibregl-canvas-container.maplibregl-interactive.maplibregl-track-pointer{cursor:pointer}
[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-zoom-rotate,[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-zoom-rotate .maplibregl-canvas{touch-action:pan-x pan-y}
[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-drag-pan,[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-drag-pan .maplibregl-canvas{touch-action:pinch-zoom}
[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-zoom-rotate.maplibregl-touch-drag-pan,[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-zoom-rotate.maplibregl-touch-drag-pan .maplibregl-canvas{touch-action:none}
[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-drag-pan.maplibregl-cooperative-gestures,[data-ab-map] .maplibregl-canvas-container.maplibregl-touch-drag-pan.maplibregl-cooperative-gestures .maplibregl-canvas{touch-action:pan-x pan-y}
[data-ab-map] .maplibregl-marker{position:absolute;top:0;left:0;will-change:transform}
[data-ab-map] .maplibregl-boxzoom{position:absolute;top:0;left:0;width:0;height:0;background:#fff;border:2px dotted #202020;opacity:.5}
[data-ab-map] .maplibregl-cooperative-gesture-screen{background:rgba(0,0,0,.45);position:absolute;inset:0;display:flex;justify-content:center;align-items:center;color:#fff;padding:1rem;font:600 15px/1.3 system-ui,sans-serif;text-align:center;opacity:0;pointer-events:none;transition:opacity 1s 1s;z-index:7}
[data-ab-map] .maplibregl-cooperative-gesture-screen.maplibregl-show{opacity:1;transition:opacity .05s}
[data-ab-map] .maplibregl-cooperative-gesture-screen .maplibregl-mobile-message{display:none}
@media (hover:none),(pointer:coarse){[data-ab-map] .maplibregl-cooperative-gesture-screen .maplibregl-desktop-message{display:none}[data-ab-map] .maplibregl-cooperative-gesture-screen .maplibregl-mobile-message{display:block}}
[data-ab-map] .ab-map-ui{position:absolute;z-index:5}
[data-ab-map] .ab-map-zoom{right:10px;top:10px;display:grid;background:#fff;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.18);overflow:hidden}
[data-ab-map] .ab-map-zoom button{width:34px;height:34px;border:0;background:none;font:inherit;font-size:20px;line-height:1;color:#111;cursor:pointer}
[data-ab-map] .ab-map-zoom button+button{border-top:1px solid #eee}
[data-ab-map] .ab-map-zoom button:hover{background:#f3f3f3}
[data-ab-map] .ab-map-credit{right:0;bottom:0;background:rgba(255,255,255,.82);color:#333;font:11px/1.4 system-ui,sans-serif;padding:2px 6px;border-top-left-radius:6px}
[data-ab-map] .ab-map-credit a{color:inherit}
[data-ab-map][data-theme=dark] .ab-map-credit{background:rgba(20,20,20,.75);color:#ddd}
[data-ab-map] .ab-map-failed{inset:0;display:grid;place-items:center;font:14px/1.4 system-ui,sans-serif;color:#555;text-align:center;padding:20px}`}
          </style>
          <div ref={boxRef} className="ab-map-box" />
          {children}
          {failed ? <div className="ab-map-ui ab-map-failed">{L.failed}</div> : null}
          {controls ? (
            <div className="ab-map-ui ab-map-zoom" data-ab-map-ui="">
              <button type="button" aria-label={L.zoomIn} onClick={() => inst.map?.zoomIn()}>+</button>
              <button type="button" aria-label={L.zoomOut} onClick={() => inst.map?.zoomOut()}>−</button>
            </div>
          ) : null}
          <div className="ab-map-ui ab-map-credit" data-ab-map-ui="">
            {credit} ·{" "}
            <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer">Report a map issue</a>
          </div>
        </div>
      </InstanceContext.Provider>
    </MapContext.Provider>
  );
});

// ---------------------------------------------------------------------------
// Overlays
// ---------------------------------------------------------------------------

type MarkerProps = {
  position: LatLng;
  children: ReactNode;
  /** Which point of the marker sits on the position. */
  anchor?: "bottom" | "center";
  className?: string;
  style?: CSSProperties;
  zIndex?: number;
};

/** Anything (a pin, a price tag, a photo) placed at a point on the map. It's plain HTML and moves with the map. */
export function MapMarker({ position, children, anchor = "bottom", className = "", style, zIndex }: MarkerProps) {
  const { map, lib } = useContext(InstanceContext);
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const marker = useRef<MlMarker | null>(null);
  useEffect(() => setEl(document.createElement("div")), []);
  useEffect(() => {
    if (!map || !lib || !el) return;
    const mk = new lib.Marker({ element: el, anchor }).setLngLat(ll(position)).addTo(map);
    marker.current = mk;
    return () => {
      mk.remove();
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, lib, el, anchor]);
  useEffect(() => {
    marker.current?.setLngLat(ll(position));
  }, [position[0], position[1]]);
  const lastClass = useRef("");
  useEffect(() => {
    if (!el) return;
    // MapLibre puts its own classes on the element, so only add and remove ours.
    const next = `ab-map-marker ${className}`.split(/\s+/).filter(Boolean);
    lastClass.current.split(/\s+/).filter(Boolean).forEach((c) => !next.includes(c) && el.classList.remove(c));
    next.forEach((c) => el.classList.add(c));
    lastClass.current = next.join(" ");
    el.style.zIndex = zIndex == null ? "" : String(zIndex);
    if (style) Object.assign(el.style, style);
  });
  return el ? createPortal(children, el) : null;
}

type PathProps = {
  points: LatLng[];
  /** Close the shape and fill it (an area) instead of a line. */
  closed?: boolean;
  color?: string;
  width?: number;
  fill?: string;
  fillOpacity?: number;
  dashed?: boolean;
  /** Only this share of the line is drawn (0–1), for routes that grow. */
  progress?: number;
  onClick?: () => void;
  onHover?: (over: boolean) => void;
  /** Accessible name; shown as a tooltip-free label for screen readers in the legend you provide. */
  title?: string;
};

/** Points along the line up to `t` (0–1) of its length (measured on the map). */
function partial(points: LatLng[], t: number): LatLng[] {
  if (t >= 1 || points.length < 2) return points;
  if (t <= 0) return [points[0], points[0]];
  const w = points.map(toWorld);
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < w.length; i++) {
    const d = Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let left = total * t;
  const out: LatLng[] = [points[0]];
  for (let i = 1; i < points.length; i++) {
    if (left >= seg[i - 1]) {
      out.push(points[i]);
      left -= seg[i - 1];
    } else {
      const k = seg[i - 1] ? left / seg[i - 1] : 0;
      out.push(fromWorld([w[i - 1][0] + (w[i][0] - w[i - 1][0]) * k, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * k]));
      break;
    }
  }
  return out;
}

/** A line (route) or an area (zone) drawn on the map, under the markers. Line width stays the same at every zoom. */
export function MapPath({ points, closed = false, color = "#f2b705", width = 4, fill, fillOpacity = 0.25, dashed = false, progress = 1, onClick, onHover }: PathProps) {
  const { map, styleKey, clickable } = useContext(InstanceContext);
  const id = "ab-path" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const cbs = useRef({ onClick, onHover });
  cbs.current = { onClick, onHover };
  const data = useMemo(() => {
    const pts = closed ? points : partial(points, progress);
    const coords = pts.map(ll);
    return {
      type: "Feature" as const,
      properties: {},
      geometry: closed
        ? { type: "Polygon" as const, coordinates: [[...coords, coords[0]]] }
        : { type: "LineString" as const, coordinates: coords.length > 1 ? coords : [coords[0], coords[0]] },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(points), closed, progress]);
  const dataRef = useRef(data);
  dataRef.current = data;
  const paint = useRef({ color, width, fill, fillOpacity });
  paint.current = { color, width, fill, fillOpacity };

  // Add the source and layers (again after every style change).
  useEffect(() => {
    if (!map || !points.length) return;
    const fillId = `${id}-fill`, lineId = `${id}-line`;
    const p = paint.current;
    map.addSource(id, { type: "geojson", data: dataRef.current });
    if (closed) map.addLayer({ id: fillId, type: "fill", source: id, paint: { "fill-color": p.fill ?? p.color, "fill-opacity": p.fillOpacity } });
    map.addLayer({
      id: lineId,
      type: "line",
      source: id,
      layout: { "line-cap": dashed ? "butt" : "round", "line-join": "round" },
      paint: { "line-color": p.color, "line-width": p.width, ...(dashed ? { "line-dasharray": [2, 2] } : {}) },
    });
    const hit = closed ? fillId : lineId;
    const interactive = !!(cbs.current.onClick || cbs.current.onHover);
    const canvas = map.getCanvas();
    const enter = () => {
      if (cbs.current.onClick) canvas.style.cursor = "pointer";
      cbs.current.onHover?.(true);
    };
    const leave = () => {
      canvas.style.cursor = "";
      cbs.current.onHover?.(false);
    };
    const click = () => cbs.current.onClick?.();
    if (interactive) {
      map.on("mouseenter", hit, enter);
      map.on("mouseleave", hit, leave);
      map.on("click", hit, click);
    }
    if (cbs.current.onClick) clickable.add(hit);
    return () => {
      clickable.delete(hit);
      try {
        if (interactive) {
          map.off("mouseenter", hit, enter);
          map.off("mouseleave", hit, leave);
          map.off("click", hit, click);
        }
        if (map.getLayer(lineId)) map.removeLayer(lineId);
        if (map.getLayer(fillId)) map.removeLayer(fillId);
        if (map.getSource(id)) map.removeSource(id);
      } catch {
        /* the map was removed */
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, styleKey, closed, dashed, !!onClick, !!onHover, points.length > 0]);

  useEffect(() => {
    (map?.getSource(id) as GeoJSONSource | undefined)?.setData(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, map]);

  useEffect(() => {
    if (!map) return;
    const lineId = `${id}-line`, fillId = `${id}-fill`;
    if (map.getLayer(lineId)) {
      map.setPaintProperty(lineId, "line-color", color);
      map.setPaintProperty(lineId, "line-width", width);
    }
    if (map.getLayer(fillId)) {
      map.setPaintProperty(fillId, "fill-color", fill ?? color);
      map.setPaintProperty(fillId, "fill-opacity", fillOpacity);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, styleKey, color, width, fill, fillOpacity]);

  return null;
}

/**
 * Group points that sit close together on screen into clusters. Call it again when the map stops moving
 * (onMoveEnd); `radius` is in screen pixels.
 */
export function clusterPoints<T extends { position: LatLng }>(items: T[], map: MapApi | null, radius = 48): { position: LatLng; items: T[] }[] {
  if (!map) return items.map((i) => ({ position: i.position, items: [i] }));
  const out: { x: number; y: number; items: T[] }[] = [];
  for (const it of items) {
    const [x, y] = map.project(it.position);
    const hit = out.find((c) => Math.hypot(c.x - x, c.y - y) < radius);
    if (hit) {
      hit.items.push(it);
      hit.x = (hit.x * (hit.items.length - 1) + x) / hit.items.length;
      hit.y = (hit.y * (hit.items.length - 1) + y) / hit.items.length;
    } else out.push({ x, y, items: [it] });
  }
  return out.map((c) => ({ position: c.items.length === 1 ? c.items[0].position : map.unproject(c.x, c.y), items: c.items }));
}

export default MapView;
