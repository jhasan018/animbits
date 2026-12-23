"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type PlotStatus = "available" | "booked" | "sold";

export type Plot = {
  id: string;
  /** Corners of the plot, in the coordinates of the map image (its pixel size). */
  points: [number, number][];
  status: PlotStatus;
  /** Name shown on the card, e.g. "Plot B-12". */
  label: string;
  /** A number is formatted as money; a string is shown as it is. */
  price?: number | string;
  /** e.g. "5 katha" or "1,450 sq ft". */
  area?: string;
  image?: string;
  /** Extra lines on the card. */
  details?: string[];
  href?: string;
};

export type MapPin = {
  id: string;
  x: number;
  y: number;
  label: string;
  /** Shown on the pin instead of the label. A number is formatted as money. */
  price?: number | string;
  image?: string;
  details?: string[];
  href?: string;
  color?: string;
};

type Selected = { kind: "plot"; item: Plot } | { kind: "pin"; item: MapPin };

type PropertyMapProps = {
  /** The map: a site plan, a master plan or a drawn neighbourhood map. */
  src: string;
  alt: string;
  /** Size of the map image in its own pixels. Plot and pin coordinates use the same units. */
  width: number;
  height: number;
  plots?: Plot[];
  pins?: MapPin[];
  className?: string;
  style?: CSSProperties;
  /** Height of the map on the page (any CSS length). */
  viewHeight?: number | string;
  statusColors?: Record<PlotStatus, string>;
  /** Words for each status, e.g. Bangla. */
  statusLabels?: Record<PlotStatus, string>;
  /** Show the legend. Its buttons also hide and show each status. */
  legend?: boolean;
  /** Formatting for number prices. */
  locale?: string;
  currency?: string;
  formatPrice?: (n: number) => string;
  /** Text of the link on the card. */
  linkLabel?: string;
  /** Largest zoom, as a multiple of the fitted size. */
  maxZoom?: number;
  onSelect?: (item: Plot | MapPin | null) => void;
  /** Replace the built-in detail card. */
  renderCard?: (item: Plot | MapPin, close: () => void) => ReactNode;
  /** Accessible name. */
  label?: string;
};

const DEFAULT_COLORS: Record<PlotStatus, string> = { available: "#22c55e", booked: "#f59e0b", sold: "#ef4444" };
const DEFAULT_LABELS: Record<PlotStatus, string> = { available: "Available", booked: "Booked", sold: "Sold" };
const STATUSES: PlotStatus[] = ["available", "booked", "sold"];

const centroid = (pts: [number, number][]) => {
  let x = 0, y = 0;
  for (const p of pts) { x += p[0]; y += p[1]; }
  return [x / pts.length, y / pts.length] as [number, number];
};
const bbox = (pts: [number, number][]) => {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 };
};
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * An interactive map for real-estate sites, with no map library: plots colored by status that you
 * can filter and click, price pins, a detail card, and drag, pinch and zoom.
 * Works with any picture: a site plan, a master plan or a drawn map of the area.
 */
export default function PropertyMap({
  src,
  alt,
  width,
  height,
  plots = [],
  pins = [],
  className = "",
  style,
  viewHeight = 560,
  statusColors = DEFAULT_COLORS,
  statusLabels = DEFAULT_LABELS,
  legend = true,
  locale = "en-IN",
  currency = "BDT",
  formatPrice,
  linkLabel = "View details",
  maxZoom = 4,
  onSelect,
  renderCard,
  label = "Property map",
}: PropertyMapProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const pinLayerRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const view = useRef({ x: 0, y: 0, k: 1, fit: 1 });
  const flyRef = useRef<(box: { x0: number; y0: number; x1: number; y1: number } | null) => void>(() => {});
  const zoomRef = useRef<(f: number) => void>(() => {});
  const applyRef = useRef<() => void>(() => {});
  const [hidden, setHidden] = useState<Record<PlotStatus, boolean>>({ available: false, booked: false, sold: false });
  const [selected, setSelected] = useState<Selected | null>(null);
  const [entered, setEntered] = useState(false);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  const money = useMemo(() => {
    if (formatPrice) return formatPrice;
    try {
      const f = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 });
      return (n: number) => f.format(n);
    } catch {
      return (n: number) => String(n);
    }
  }, [formatPrice, locale, currency]);
  const priceText = (p?: number | string) => (p == null ? "" : typeof p === "number" ? money(p) : p);

  const counts = useMemo(() => {
    const c: Record<PlotStatus, number> = { available: 0, booked: 0, sold: 0 };
    for (const p of plots) c[p.status]++;
    return c;
  }, [plots]);

  // ---- View: fit, pan, zoom, fly ----
  useEffect(() => {
    const root = rootRef.current;
    const layer = layerRef.current;
    const pinLayer = pinLayerRef.current;
    if (!root || !layer || !pinLayer) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const v = view.current;
    let raf = 0;

    const apply = () => {
      layer.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.k})`;
      // Pins stay the same size on screen; only their position follows the map.
      for (const el of Array.from(pinLayer.children) as HTMLElement[]) {
        const x = parseFloat(el.dataset.x || "0") * v.k + v.x;
        const y = parseFloat(el.dataset.y || "0") * v.k + v.y;
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      }
      root.style.setProperty("--ab-pm-k", String(v.k));
    };
    applyRef.current = apply;
    const clamp = () => {
      const W = root.clientWidth, H = root.clientHeight;
      v.k = Math.max(v.fit, Math.min(v.fit * maxZoom, v.k));
      const w = width * v.k, h = height * v.k;
      // Keep the map covering the view (or centred when smaller).
      v.x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, v.x));
      v.y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, v.y));
    };
    const fit = () => {
      const W = root.clientWidth, H = root.clientHeight;
      const was = v.fit;
      v.fit = Math.min(W / width, H / height);
      if (was === 1 && v.k === 1) v.k = v.fit;
      else v.k = (v.k / was) * v.fit;
      clamp();
      apply();
    };
    const tween = (to: { x: number; y: number; k: number }) => {
      cancelAnimationFrame(raf);
      if (reduced) {
        Object.assign(v, to);
        clamp();
        apply();
        return;
      }
      const from = { x: v.x, y: v.y, k: v.k };
      const t0 = performance.now();
      const dur = 650;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / dur);
        const e = ease(t);
        v.k = from.k + (to.k - from.k) * e;
        v.x = from.x + (to.x - from.x) * e;
        v.y = from.y + (to.y - from.y) * e;
        apply();
        if (t < 1) raf = requestAnimationFrame(step);
        else { clamp(); apply(); }
      };
      raf = requestAnimationFrame(step);
    };
    const zoomAt = (f: number, cx: number, cy: number, animate = false) => {
      const k = Math.max(v.fit, Math.min(v.fit * maxZoom, v.k * f));
      const x = cx - ((cx - v.x) / v.k) * k;
      const y = cy - ((cy - v.y) / v.k) * k;
      if (animate) {
        const W = root.clientWidth, H = root.clientHeight;
        const w = width * k, h = height * k;
        tween({
          k,
          x: w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x)),
          y: h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y)),
        });
      } else {
        v.k = k;
        v.x = x;
        v.y = y;
        clamp();
        apply();
      }
    };
    zoomRef.current = (f) => (f === 0 ? tween({ k: v.fit, x: (root.clientWidth - width * v.fit) / 2, y: (root.clientHeight - height * v.fit) / 2 }) : zoomAt(f, root.clientWidth / 2, root.clientHeight / 2, true));
    flyRef.current = (box) => {
      if (!box) return;
      const W = root.clientWidth, H = root.clientHeight;
      const pad = 0.28;
      const bw = Math.max(1, box.x1 - box.x0), bh = Math.max(1, box.y1 - box.y0);
      const k = Math.max(v.fit, Math.min(v.fit * maxZoom, Math.min((W * (1 - pad * 2)) / bw, (H * (1 - pad * 2)) / bh), v.fit * 2.2));
      // Leave room for the card at the bottom on small screens.
      const cy = (box.y0 + box.y1) / 2, cx = (box.x0 + box.x1) / 2;
      const offY = W < 640 ? H * 0.18 : 0;
      const w = width * k, h = height * k;
      let x = W / 2 - cx * k, y = H / 2 - offY - cy * k;
      x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x));
      y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y));
      tween({ k, x, y });
    };

    const showHint = (text: string) => {
      const h = hintRef.current;
      if (!h) return;
      h.textContent = text;
      h.style.opacity = "1";
      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => (h.style.opacity = "0"), 1400);
    };
    let hintTimer: ReturnType<typeof setTimeout> | undefined;
    const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

    // Mouse: drag to pan; ⌘/Ctrl + wheel (and trackpad pinch) to zoom.
    let drag: { x: number; y: number; vx: number; vy: number; moved: number; id: number } | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if ((e.target as Element).closest("[data-ab-pm-ui]")) return;
      cancelAnimationFrame(raf);
      drag = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, moved: 0, id: e.pointerId };
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
      if (drag.moved > 4) {
        if (!root.hasPointerCapture(e.pointerId)) root.setPointerCapture(e.pointerId);
        root.dataset.dragging = "";
        v.x = drag.vx + dx;
        v.y = drag.vy + dy;
        clamp();
        apply();
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId);
      // Swallow the click that ends a drag, so it doesn't select a plot.
      if (drag.moved > 4) root.addEventListener("click", (ev) => ev.stopPropagation(), { capture: true, once: true });
      delete root.dataset.dragging;
      drag = null;
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) {
        showHint(mac ? "Hold ⌘ and scroll to zoom" : "Hold Ctrl and scroll to zoom");
        return;
      }
      e.preventDefault();
      const r = root.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    };
    const onDbl = (e: MouseEvent) => {
      if ((e.target as Element).closest("[data-ab-pm-ui]")) return;
      const r = root.getBoundingClientRect();
      zoomAt(2, e.clientX - r.left, e.clientY - r.top, true);
    };

    // Touch: one finger scrolls the page, two fingers move and pinch the map.
    let pinch: { d: number; cx: number; cy: number; k: number; x: number; y: number } | null = null;
    const touchInfo = (t: TouchList) => {
      const r = root.getBoundingClientRect();
      const a = t[0], b = t[1];
      return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), cx: (a.clientX + b.clientX) / 2 - r.left, cy: (a.clientY + b.clientY) / 2 - r.top };
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const i = touchInfo(e.touches);
        pinch = { ...i, k: v.k, x: v.x, y: v.y };
        cancelAnimationFrame(raf);
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1 && !pinch) {
        if (!(e.target as Element).closest("[data-ab-pm-ui]")) showHint("Use two fingers to move the map");
        return;
      }
      if (e.touches.length !== 2 || !pinch) return;
      e.preventDefault();
      const i = touchInfo(e.touches);
      const k = Math.max(v.fit, Math.min(v.fit * maxZoom, pinch.k * (i.d / pinch.d)));
      // Keep the map point under the first midpoint under the fingers.
      const mx = (pinch.cx - pinch.x) / pinch.k, my = (pinch.cy - pinch.y) / pinch.k;
      v.k = k;
      v.x = i.cx - mx * k;
      v.y = i.cy - my * k;
      clamp();
      apply();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) pinch = null;
    };

    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("wheel", onWheel, { passive: false });
    root.addEventListener("dblclick", onDbl);
    root.addEventListener("touchstart", onTouchStart, { passive: true });
    root.addEventListener("touchmove", onTouchMove, { passive: false });
    root.addEventListener("touchend", onTouchEnd);
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    fit();
    // Plots and pins arrive with a ripple the first time the map is seen.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setEntered(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(hintTimer);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("wheel", onWheel);
      root.removeEventListener("dblclick", onDbl);
      root.removeEventListener("touchstart", onTouchStart);
      root.removeEventListener("touchmove", onTouchMove);
      root.removeEventListener("touchend", onTouchEnd);
    };
  }, [width, height, maxZoom]);

  // Re-place pins when they change.
  useEffect(() => applyRef.current(), [pins]);

  const choose = useCallback((s: Selected | null) => {
    setSelected(s);
    selectRef.current?.(s ? s.item : null);
    if (!s) return;
    if (s.kind === "plot") flyRef.current(bbox(s.item.points));
    else flyRef.current({ x0: s.item.x - 60, y0: s.item.y - 60, x1: s.item.x + 60, y1: s.item.y + 60 });
  }, []);
  const close = useCallback(() => {
    setSelected(null);
    selectRef.current?.(null);
  }, []);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, close]);

  // Hover tooltip for plots (mouse only).
  const showTip = (p: Plot | null, e?: React.PointerEvent) => {
    const tip = tipRef.current;
    const root = rootRef.current;
    if (!tip || !root) return;
    if (!p || !e || e.pointerType !== "mouse") {
      tip.style.opacity = "0";
      return;
    }
    const r = root.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    tip.firstElementChild!.textContent = p.label;
    tip.lastElementChild!.textContent = [statusLabels[p.status], p.area, priceText(p.price)].filter(Boolean).join(" · ");
    const flip = x > r.width - 220;
    tip.style.transform = `translate3d(${flip ? x - 14 : x + 14}px, ${y + 14}px, 0) translateX(${flip ? "-100%" : "0"})`;
    tip.style.opacity = "1";
  };

  const ariaFor = (p: Plot) => [p.label, statusLabels[p.status], p.area, priceText(p.price)].filter(Boolean).join(", ");
  const [mx, my] = [width / 2, height / 2];
  const maxDist = Math.hypot(mx, my);

  const card = selected
    ? renderCard
      ? renderCard(selected.item, close)
      : (() => {
          const it = selected.item;
          const status = selected.kind === "plot" ? selected.item.status : null;
          const price = priceText(it.price);
          return (
            <div className="ab-pm-card" role="dialog" aria-label={it.label} data-ab-pm-ui="">
              {it.image ? <img src={it.image} alt="" /> : null}
              <div className="ab-pm-card-body">
                <div className="ab-pm-card-top">
                  <h3>{it.label}</h3>
                  <button type="button" className="ab-pm-x" aria-label="Close" onClick={close}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                  </button>
                </div>
                {status ? (
                  <span className="ab-pm-chip" style={{ ["--c" as string]: statusColors[status] }}>
                    {statusLabels[status]}
                  </span>
                ) : null}
                {price ? <p className="ab-pm-price">{price}</p> : null}
                {selected.kind === "plot" && selected.item.area ? <p className="ab-pm-meta">{selected.item.area}</p> : null}
                {it.details?.map((d) => <p key={d} className="ab-pm-meta">{d}</p>)}
                {it.href ? <a className="ab-pm-link" href={it.href}>{linkLabel}</a> : null}
              </div>
            </div>
          );
        })()
    : null;

  return (
    <div
      ref={rootRef}
      className={className}
      data-ab-pm=""
      data-entered={entered ? "" : undefined}
      role="region"
      aria-label={label}
      style={{ height: viewHeight, ...style }}
    >
      <style href="animbits-property-map" precedence="animbits">
        {`[data-ab-pm]{position:relative;overflow:hidden;background:#e9e6df;border-radius:14px;user-select:none;-webkit-user-select:none;cursor:grab;font:inherit;color:#111}
[data-ab-pm][data-dragging]{cursor:grabbing}
[data-ab-pm] .ab-pm-layer{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
[data-ab-pm] .ab-pm-layer>img{display:block;pointer-events:none;-webkit-user-drag:none}
[data-ab-pm] .ab-pm-layer>svg{position:absolute;inset:0;overflow:visible}
[data-ab-pm] polygon{fill:var(--c);fill-opacity:.32;stroke:#fff;stroke-width:calc(1.5px / var(--ab-pm-k,1));stroke-linejoin:round;cursor:pointer;outline:none;opacity:0;transform-box:fill-box;transform-origin:center;transition:fill-opacity .2s ease,opacity .5s ease,transform .5s cubic-bezier(.34,1.56,.64,1);transform:scale(.6)}
[data-ab-pm][data-entered] polygon{opacity:1;transform:none;transition-delay:0ms,var(--d,0ms),var(--d,0ms)}
[data-ab-pm] polygon:hover,[data-ab-pm] polygon:focus-visible{fill-opacity:.7}
[data-ab-pm] polygon:focus-visible{stroke:#111;stroke-width:calc(3px / var(--ab-pm-k,1))}
[data-ab-pm] polygon[aria-pressed=true]{fill-opacity:.85;stroke:#111;stroke-width:calc(3px / var(--ab-pm-k,1));animation:ab-pm-pulse 1.6s ease-in-out infinite}
[data-ab-pm] polygon[data-off]{opacity:.12!important;pointer-events:none;fill-opacity:.1}
@keyframes ab-pm-pulse{50%{fill-opacity:.55}}
[data-ab-pm] .ab-pm-pins{position:absolute;inset:0;pointer-events:none}
[data-ab-pm] .ab-pm-pin{position:absolute;left:0;top:0;pointer-events:auto}
[data-ab-pm] .ab-pm-pin>button{position:absolute;left:0;bottom:6px;transform:translateX(-50%) translateY(-14px) scale(.4);opacity:0;transition:transform .5s cubic-bezier(.34,1.56,.64,1),opacity .3s ease,background .2s,color .2s;font:inherit;font-size:13px;font-weight:700;line-height:1;white-space:nowrap;padding:7px 10px;border:0;border-radius:99px;background:#fff;color:#111;box-shadow:0 4px 14px rgba(0,0,0,.22);cursor:pointer}
[data-ab-pm] .ab-pm-pin>button::after{content:"";position:absolute;left:50%;bottom:-5px;width:10px;height:10px;background:inherit;transform:translateX(-50%) rotate(45deg);border-radius:0 0 3px 0;z-index:-1}
[data-ab-pm][data-entered] .ab-pm-pin>button{transform:translateX(-50%);opacity:1;transition-delay:var(--d,0ms)}
[data-ab-pm] .ab-pm-pin>button:hover,[data-ab-pm] .ab-pm-pin>button:focus-visible,[data-ab-pm] .ab-pm-pin>button[aria-pressed=true]{background:#111;color:#fff;transform:translateX(-50%) scale(1.1);transition-delay:0ms;z-index:2;outline:none}
[data-ab-pm] .ab-pm-tip{position:absolute;left:0;top:0;pointer-events:none;opacity:0;transition:opacity .15s;background:#111;color:#fff;border-radius:10px;padding:8px 11px;font-size:13px;line-height:1.35;box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:5;white-space:nowrap}
[data-ab-pm] .ab-pm-tip b{display:block;font-size:14px}
[data-ab-pm] .ab-pm-tip span{opacity:.75}
[data-ab-pm] .ab-pm-hint{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(0,0,0,.72);color:#fff;padding:10px 16px;border-radius:99px;font-size:14px;font-weight:600;opacity:0;transition:opacity .3s;pointer-events:none;z-index:6}
[data-ab-pm] .ab-pm-ui{position:absolute;z-index:4;cursor:auto}
[data-ab-pm] .ab-pm-zoom{right:12px;top:12px;display:grid;background:#fff;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.15);overflow:hidden}
[data-ab-pm] .ab-pm-zoom button{width:36px;height:36px;border:0;background:none;font:inherit;font-size:20px;line-height:1;cursor:pointer;color:#111}
[data-ab-pm] .ab-pm-zoom button+button{border-top:1px solid #eee}
[data-ab-pm] .ab-pm-zoom button:hover{background:#f3f3f3}
[data-ab-pm] .ab-pm-legend{left:12px;top:12px;right:60px;display:flex;flex-wrap:wrap;gap:6px;pointer-events:none}
[data-ab-pm] .ab-pm-legend>*{pointer-events:auto}
[data-ab-pm] .ab-pm-legend button{display:inline-flex;align-items:center;gap:7px;height:32px;padding:0 12px;border:0;border-radius:99px;background:#fff;color:#111;font:inherit;font-size:13px;font-weight:600;box-shadow:0 2px 10px rgba(0,0,0,.12);cursor:pointer;transition:opacity .2s}
[data-ab-pm] .ab-pm-legend button i{width:10px;height:10px;border-radius:3px;background:var(--c)}
[data-ab-pm] .ab-pm-legend button[aria-pressed=false]{opacity:.5}
[data-ab-pm] .ab-pm-legend button[aria-pressed=false] i{background:transparent;box-shadow:inset 0 0 0 2px var(--c)}
[data-ab-pm] .ab-pm-card{position:absolute;z-index:5;left:12px;bottom:12px;width:min(300px,calc(100% - 24px));background:#fff;color:#111;border-radius:14px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.28);cursor:auto;animation:ab-pm-card .4s cubic-bezier(.22,1,.36,1)}
@keyframes ab-pm-card{from{opacity:0;transform:translateY(16px) scale(.97)}}
[data-ab-pm] .ab-pm-card img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}
[data-ab-pm] .ab-pm-card-body{padding:14px 16px 16px}
[data-ab-pm] .ab-pm-card-top{display:flex;justify-content:space-between;align-items:start;gap:10px}
[data-ab-pm] .ab-pm-card h3{margin:0;font-size:18px;line-height:1.2}
[data-ab-pm] .ab-pm-x{border:0;background:#f1f1f1;border-radius:99px;width:28px;height:28px;display:grid;place-items:center;cursor:pointer;color:#111;flex:none}
[data-ab-pm] .ab-pm-chip{display:inline-flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;font-weight:700;padding:4px 9px;border-radius:99px;background:color-mix(in srgb,var(--c) 18%,white);color:color-mix(in srgb,var(--c) 70%,black)}
[data-ab-pm] .ab-pm-price{margin:10px 0 0;font-size:22px;font-weight:800}
[data-ab-pm] .ab-pm-meta{margin:4px 0 0;font-size:14px;color:#555}
[data-ab-pm] .ab-pm-link{display:inline-block;margin-top:12px;font-weight:700;font-size:14px;color:#111;background:#f2f2f2;padding:9px 14px;border-radius:99px;text-decoration:none}
[data-ab-pm] .ab-pm-link:hover{background:#111;color:#fff}
@media (max-width:640px){[data-ab-pm] .ab-pm-card{left:8px;right:8px;bottom:8px;width:auto}[data-ab-pm] .ab-pm-card img{aspect-ratio:21/9}}
@media (prefers-reduced-motion:reduce){[data-ab-pm] polygon,[data-ab-pm] .ab-pm-pin>button{transition:none!important;animation:none!important}[data-ab-pm] polygon{opacity:1;transform:none}[data-ab-pm] .ab-pm-pin>button{opacity:1;transform:translateX(-50%)}[data-ab-pm] .ab-pm-card{animation:none}}`}
      </style>
      <div ref={layerRef} className="ab-pm-layer" style={{ width, height }}>
        <img src={src} alt={alt} width={width} height={height} draggable={false} />
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-label="Plots" role="group">
          {plots.map((p) => {
            const [cx, cy] = centroid(p.points);
            const d = Math.round((Math.hypot(cx - mx, cy - my) / maxDist) * 700);
            const on = selected?.kind === "plot" && selected.item.id === p.id;
            return (
              <polygon
                key={p.id}
                points={p.points.map((q) => q.join(",")).join(" ")}
                role="button"
                tabIndex={hidden[p.status] ? -1 : 0}
                aria-label={ariaFor(p)}
                aria-pressed={on}
                data-off={hidden[p.status] ? "" : undefined}
                style={{ ["--c" as string]: statusColors[p.status], ["--d" as string]: `${d}ms` }}
                onPointerMove={(e) => showTip(p, e)}
                onPointerLeave={() => showTip(null)}
                onClick={() => {
                  showTip(null);
                  choose({ kind: "plot", item: p });
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose({ kind: "plot", item: p });
                  }
                }}
              />
            );
          })}
        </svg>
      </div>
      <div ref={pinLayerRef} className="ab-pm-pins">
        {pins.map((p, i) => {
          const on = selected?.kind === "pin" && selected.item.id === p.id;
          return (
            <div key={p.id} className="ab-pm-pin" data-x={p.x} data-y={p.y} data-ab-pm-ui="">
              <button
                type="button"
                aria-pressed={on}
                aria-label={[p.label, priceText(p.price)].filter(Boolean).join(", ")}
                style={{ ["--d" as string]: `${300 + i * 90}ms`, ...(p.color && !on ? { background: p.color } : null) }}
                onClick={() => choose({ kind: "pin", item: p })}
              >
                {p.price != null ? priceText(p.price) : p.label}
              </button>
            </div>
          );
        })}
      </div>
      {legend && plots.length ? (
        <div className="ab-pm-ui ab-pm-legend" data-ab-pm-ui="" role="group" aria-label="Show plots by status">
          {STATUSES.filter((s) => counts[s]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={!hidden[s]}
              style={{ ["--c" as string]: statusColors[s] }}
              onClick={() => setHidden((h) => ({ ...h, [s]: !h[s] }))}
            >
              <i aria-hidden="true" />
              {statusLabels[s]} {counts[s]}
            </button>
          ))}
        </div>
      ) : null}
      <div className="ab-pm-ui ab-pm-zoom" data-ab-pm-ui="">
        <button type="button" aria-label="Zoom in" onClick={() => zoomRef.current(1.6)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomRef.current(1 / 1.6)}>−</button>
        <button type="button" aria-label="Show the whole map" onClick={() => zoomRef.current(0)} style={{ fontSize: 15 }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></svg>
        </button>
      </div>
      <div ref={tipRef} className="ab-pm-tip" aria-hidden="true"><b /><span /></div>
      <div ref={hintRef} className="ab-pm-hint" aria-hidden="true" />
      {card}
    </div>
  );
}
