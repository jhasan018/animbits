"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { MapMarker, MapPath, MapView, toWorld, type LatLng, type MapApi } from "./MapView";
import type { StyleSpecification } from "maplibre-gl";

export type Chapter = {
  id: string;
  title: ReactNode;
  body?: ReactNode;
  /** Where the map goes for this chapter. */
  position: LatLng;
  zoom?: number;
  /** Small label on the map pin, e.g. a year. */
  pin?: string;
  image?: string;
};

type StoryMapProps = {
  chapters: Chapter[];
  /** Draw a route through the chapters as you go. */
  route?: boolean;
  color?: string;
  theme?: "light" | "dark";
  /** MapLibre style URL or object; see MapView. Defaults to OpenFreeMap. */
  mapStyle?: string | StyleSpecification;
  tileUrl?: string;
  attribution?: ReactNode;
  /** Distance from the top of the screen where the map sticks, in px. */
  top?: number;
  className?: string;
  style?: CSSProperties;
  /** Class for each chapter card. */
  chapterClassName?: string;
};

/**
 * A story told on a map: as you scroll through the chapters, the map flies from place to place and the route
 * draws itself between them. Company histories, tours, journeys. The map sticks beside the text (above it on
 * phones), and every chapter stays readable as plain text.
 */
export default function StoryMap({
  chapters,
  route = true,
  color = "#f2b705",
  theme = "light",
  mapStyle,
  tileUrl,
  attribution,
  top = 0,
  className = "",
  style,
  chapterClassName = "",
}: StoryMapProps) {
  const mapRef = useRef<MapApi>(null);
  const [active, setActive] = useState(0);
  const [drawn, setDrawn] = useState(0); // how much of the route is drawn, 0..1
  const items = useRef<(HTMLElement | null)[]>([]);
  const drawnRef = useRef(0);

  // The chapter whose card crosses the middle of the screen is the active one.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [chapters.length]);

  // Fly to the active chapter, and grow the route up to it.
  useEffect(() => {
    const c = chapters[active];
    if (!c) return;
    mapRef.current?.flyTo(c.position, c.zoom ?? 13);
    if (!route || chapters.length < 2) return;
    // Share of the whole route (by length on the map) that ends at this chapter.
    const w = chapters.map((ch) => toWorld(ch.position));
    let total = 0;
    const acc = [0];
    for (let i = 1; i < w.length; i++) {
      total += Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]);
      acc.push(total);
    }
    const target = total ? acc[active] / total : 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = drawnRef.current;
    if (reduced) {
      drawnRef.current = target;
      return setDrawn(target);
    }
    let raf = 0;
    const t0 = performance.now(), dur = 1400;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - t, 3);
      drawnRef.current = from + (target - from) * e;
      setDrawn(drawnRef.current);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return (
    <div className={className} data-ab-story="" style={{ ["--ab-story" as string]: color, ["--ab-story-top" as string]: `${top}px`, ...style }}>
      <style href="animbits-story-map" precedence="animbits">
        {`[data-ab-story]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:clamp(16px,3vw,40px);align-items:start}
[data-ab-story] .ab-story-text{padding:30vh 0 40vh;display:grid;gap:45vh}
[data-ab-story] .ab-story-ch{padding:24px;border-radius:16px;background:rgba(127,127,127,.08);border:1px solid rgba(127,127,127,.2);transition:opacity .5s ease,transform .6s cubic-bezier(.22,1,.36,1);opacity:.35}
[data-ab-story] .ab-story-ch[data-on]{opacity:1;transform:translateX(6px);border-color:var(--ab-story)}
[data-ab-story] .ab-story-ch h3{margin:0 0 8px;font-size:clamp(22px,2.6vw,32px)}
[data-ab-story] .ab-story-ch img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;margin-top:14px}
[data-ab-story] .ab-story-map{position:sticky;top:var(--ab-story-top);height:calc(100vh - var(--ab-story-top));padding:16px 0;box-sizing:border-box}
[data-ab-story] .ab-story-map>div{height:100%;border-radius:16px;overflow:hidden}
[data-ab-story] .ab-story-pin{display:grid;place-items:center;min-width:30px;height:30px;padding:0 8px;border-radius:99px;background:#fff;color:#111;font:800 12px/1 system-ui,sans-serif;border:2px solid #111;box-shadow:0 4px 10px rgba(0,0,0,.25);transition:transform .4s cubic-bezier(.34,1.56,.64,1),background .3s;white-space:nowrap}
[data-ab-story] .ab-story-pin[data-on]{background:var(--ab-story);transform:scale(1.25)}
[data-ab-story] .ab-story-pin[data-future]{opacity:.45}
@media (max-width:760px){[data-ab-story]{grid-template-columns:1fr}[data-ab-story] .ab-story-map{order:-1;top:var(--ab-story-top);height:45vh;z-index:2;padding:8px 0}[data-ab-story] .ab-story-text{padding:10vh 0 30vh;gap:30vh}[data-ab-story] .ab-story-ch{backdrop-filter:blur(6px)}}
@media (prefers-reduced-motion:reduce){[data-ab-story] .ab-story-ch,[data-ab-story] .ab-story-pin{transition:none}}`}
      </style>
      <div className="ab-story-text">
        {chapters.map((c, i) => (
          <section
            key={c.id}
            ref={(el) => {
              items.current[i] = el;
            }}
            data-i={i}
            data-on={i === active ? "" : undefined}
            className={`ab-story-ch ${chapterClassName}`}
            aria-current={i === active ? "step" : undefined}
          >
            <h3>{c.title}</h3>
            {c.body}
            {c.image ? <img src={c.image} alt="" loading="lazy" /> : null}
          </section>
        ))}
      </div>
      <div className="ab-story-map">
        <MapView ref={mapRef} center={chapters[0]?.position ?? [23.78, 90.4]} zoom={chapters[0]?.zoom ?? 12} theme={theme} mapStyle={mapStyle} tileUrl={tileUrl} attribution={attribution} style={{ height: "100%" }} label="Story map">
          {route && chapters.length > 1 ? (
            <>
              <MapPath points={chapters.map((c) => c.position)} color="rgba(0,0,0,.25)" width={3} dashed />
              <MapPath points={chapters.map((c) => c.position)} color={color} width={4} progress={drawn} />
            </>
          ) : null}
          {chapters.map((c, i) => (
            <MapMarker key={c.id} position={c.position} anchor="center" zIndex={i === active ? 5 : 1}>
              <span className="ab-story-pin" data-on={i === active ? "" : undefined} data-future={i > active ? "" : undefined} aria-hidden="true">
                {c.pin ?? i + 1}
              </span>
            </MapMarker>
          ))}
        </MapView>
      </div>
    </div>
  );
}
