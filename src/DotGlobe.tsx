"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { isLand } from "./lib/land";

export type GlobeMarker = {
  lat: number;
  lng: number;
  /** Text shown beside the pin, and read out by screen readers. */
  label?: string;
  color?: string;
};

export type GlobeArc = {
  from: [lat: number, lng: number];
  to: [lat: number, lng: number];
  color?: string;
};

type DotGlobeProps = {
  className?: string;
  style?: CSSProperties;
  markers?: GlobeMarker[];
  arcs?: GlobeArc[];
  /** Point that faces the viewer at the start: [lat, lng]. */
  center?: [number, number];
  /** Turn to face this point, e.g. when someone hovers an office in a list. */
  focus?: [number, number] | null;
  /** Seconds per full turn when idle. 0 = no turning. */
  autoRotate?: number;
  /** How many points to try on the sphere; about a third land on land. */
  density?: number;
  /** Size of the land dots, in CSS px. */
  dotSize?: number;
  dotColor?: string;
  markerColor?: string;
  arcColor?: string;
  /** Color of the soft halo around the globe. Use "transparent" to turn it off. */
  glow?: string;
  /** Show the far side of the globe faintly through the front. */
  showBack?: boolean;
  /** Let people drag to turn the globe. */
  draggable?: boolean;
  /** Class for the marker labels. */
  labelClassName?: string;
  /** Accessible name. The marker labels are listed for screen readers too. */
  label?: string;
};

const RAD = Math.PI / 180;

function toXYZ(lat: number, lng: number): [number, number, number] {
  const la = lat * RAD, lo = lng * RAD;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}

/** Points along the great circle from a to b, lifted off the surface in the middle. */
function arcPoints(a: [number, number], b: [number, number], steps = 64) {
  const A = toXYZ(a[0], a[1]), B = toXYZ(b[0], b[1]);
  const dot = Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
  const om = Math.acos(dot);
  const lift = 0.08 + 0.32 * (om / Math.PI);
  const out = new Float32Array((steps + 1) * 3);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    let k1 = 1 - t, k2 = t;
    if (om > 1e-4) {
      k1 = Math.sin((1 - t) * om) / Math.sin(om);
      k2 = Math.sin(t * om) / Math.sin(om);
    }
    const h = 1 + lift * Math.sin(Math.PI * t);
    out[i * 3] = (A[0] * k1 + B[0] * k2) * h;
    out[i * 3 + 1] = (A[1] * k1 + B[1] * k2) * h;
    out[i * 3 + 2] = (A[2] * k1 + B[2] * k2) * h;
  }
  return out;
}

/**
 * A dotted globe of the world's land. Add pins for offices or customers and arcs for routes.
 * Drag to turn it; it keeps turning slowly on its own. Drawn on a 2D canvas, no WebGL needed.
 */
export default function DotGlobe({
  className = "",
  style,
  markers = [],
  arcs = [],
  center = [23.8, 90.4],
  focus = null,
  autoRotate = 50,
  density = 12000,
  dotSize = 1.6,
  dotColor = "#a3a3a3",
  markerColor = "#f2b705",
  arcColor = "#f2b705",
  glow = "rgba(242,183,5,.18)",
  showBack = true,
  draggable = true,
  labelClassName = "",
  label = "Globe",
}: DotGlobeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<(HTMLLIElement | null)[]>([]);
  const focusRef = useRef<[number, number] | null>(focus);
  const viewRef = useRef({ lng: -center[1], lat: center[0] });
  const drawRef = useRef<() => void>(() => {});
  focusRef.current = focus;

  const markerKey = JSON.stringify(markers);
  const arcKey = JSON.stringify(arcs);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Land dots, spread evenly with a Fibonacci spiral.
    const pts: number[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < density; i++) {
      const y = 1 - (2 * (i + 0.5)) / density;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      const x = Math.cos(th) * r, z = Math.sin(th) * r;
      const lat = Math.asin(y) / RAD;
      const lng = Math.atan2(x, z) / RAD;
      if (isLand(lat, lng)) pts.push(x, y, z);
    }
    const land = new Float32Array(pts);
    const mk = markers.map((m) => ({ ...m, p: toXYZ(m.lat, m.lng) }));
    const ar = arcs.map((a, i) => ({ pts: arcPoints(a.from, a.to), color: a.color ?? arcColor, phase: i * 0.37 }));

    const view = viewRef.current;
    let vLng = 0, vLat = 0;
    let W = 0, H = 0, R = 0, cx = 0, cy = 0, dpr = 1;
    let raf = 0, running = false, visible = false, last = 0, time = 0;
    let dragging = false, lastInteract = -1e9;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = root.clientWidth;
      H = root.clientHeight;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      R = Math.min(W, H) * 0.42;
      cx = W / 2;
      cy = H / 2;
      draw();
    };

    // Rotate a point into view space: spin around the pole, then tilt.
    let cl = 1, sl = 0, ct = 1, st = 0;
    const setRot = () => {
      cl = Math.cos(view.lng * RAD); sl = Math.sin(view.lng * RAD);
      ct = Math.cos(view.lat * RAD); st = Math.sin(view.lat * RAD);
    };
    const rot = (x: number, y: number, z: number): [number, number, number] => {
      const x1 = x * cl + z * sl;
      const z1 = -x * sl + z * cl;
      return [x1, y * ct - z1 * st, y * st + z1 * ct];
    };

    const draw = () => {
      setRot();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (glow !== "transparent") {
        // A ring of light just outside the edge; the globe itself stays clear.
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.3);
        g.addColorStop(0, "rgba(0,0,0,0)");
        g.addColorStop(0.7, "rgba(0,0,0,0)");
        g.addColorStop(0.77, glow);
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      // Land
      ctx.fillStyle = dotColor;
      const s = dotSize;
      for (let i = 0; i < land.length; i += 3) {
        const [x, y, z] = rot(land[i], land[i + 1], land[i + 2]);
        if (z < 0) {
          if (!showBack) continue;
          ctx.globalAlpha = 0.07 * -z;
          ctx.fillRect(cx + x * R - s * 0.35, cy - y * R - s * 0.35, s * 0.7, s * 0.7);
          continue;
        }
        ctx.globalAlpha = 0.25 + 0.75 * z;
        const d = s * (0.55 + 0.45 * z);
        ctx.fillRect(cx + x * R - d / 2, cy - y * R - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
      // Arcs: a faint full line, plus a bright pulse running along it.
      ctx.lineCap = "round";
      for (const a of ar) {
        const n = a.pts.length / 3;
        const head = reduced ? 1 : ((time * 0.35 + a.phase) % 1.6) / 1.2;
        for (let i = 1; i < n; i++) {
          const [x0, y0, z0] = rot(a.pts[i * 3 - 3], a.pts[i * 3 - 2], a.pts[i * 3 - 1]);
          const [x1, y1, z1] = rot(a.pts[i * 3], a.pts[i * 3 + 1], a.pts[i * 3 + 2]);
          const vis = (z1 > 0 || x1 * x1 + y1 * y1 > 1) && (z0 > 0 || x0 * x0 + y0 * y0 > 1);
          if (!vis) continue;
          const t = i / (n - 1);
          const near = reduced ? 1 : Math.max(0, 1 - Math.abs(t - head) / 0.22);
          ctx.strokeStyle = a.color;
          ctx.globalAlpha = 0.25 + 0.75 * near;
          ctx.lineWidth = 1 + near * 1.5;
          ctx.beginPath();
          ctx.moveTo(cx + x0 * R, cy - y0 * R);
          ctx.lineTo(cx + x1 * R, cy - y1 * R);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      // Pins
      for (let i = 0; i < mk.length; i++) {
        const m = mk[i];
        const [x, y, z] = rot(m.p[0], m.p[1], m.p[2]);
        const px = cx + x * R, py = cy - y * R;
        const el = labelsRef.current[i];
        if (el) {
          const o = Math.max(0, Math.min(1, (z - 0.1) / 0.25));
          el.style.opacity = o.toFixed(3);
          el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
        }
        if (z <= 0) continue;
        const c = m.color ?? markerColor;
        ctx.fillStyle = c;
        ctx.globalAlpha = 0.4 + 0.6 * z;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
        if (!reduced) {
          const k = (time * 0.6 + i * 0.29) % 1;
          ctx.strokeStyle = c;
          ctx.lineWidth = 1.5;
          ctx.globalAlpha = (1 - k) * z * 0.8;
          ctx.beginPath();
          ctx.arc(px, py, 3.2 + k * 14, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    drawRef.current = draw;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      const f = focusRef.current;
      if (!dragging) {
        if (f) {
          // Spring toward the focused point, the short way round.
          const dl = (((-f[1] - view.lng) % 360) + 540) % 360 - 180;
          const dla = Math.max(-60, Math.min(60, f[0])) - view.lat;
          vLng += (dl * 40 - vLng * 12) * dt;
          vLat += (dla * 40 - vLat * 12) * dt;
          lastInteract = now;
        } else if (Math.abs(vLng) + Math.abs(vLat) > 1) {
          vLng *= Math.pow(0.08, dt);
          vLat *= Math.pow(0.08, dt);
        } else if (autoRotate > 0 && !reduced && now - lastInteract > 2500) {
          vLng = 360 / autoRotate;
          vLat *= Math.pow(0.08, dt);
        } else {
          vLng *= Math.pow(0.08, dt);
        }
        view.lng += vLng * dt;
        view.lat = Math.max(-60, Math.min(60, view.lat + vLat * dt));
      }
      draw();
    };
    const start = () => {
      if (running || !visible || document.hidden) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    // Dragging
    let px = 0, py = 0, lt = 0, pid = -1;
    const onDown = (e: PointerEvent) => {
      if (!draggable || e.button !== 0) return;
      dragging = true;
      pid = e.pointerId;
      px = e.clientX;
      py = e.clientY;
      lt = performance.now();
      vLng = vLat = 0;
      root.setPointerCapture(pid);
      if (reduced) start();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      const k = 90 / R; // degrees per pixel: dragging across the radius turns about 90°
      const dx = (e.clientX - px) * k, dy = (e.clientY - py) * k;
      const now = performance.now();
      const dtm = Math.max(8, now - lt) / 1000;
      view.lng += dx;
      view.lat = Math.max(-60, Math.min(60, view.lat + dy));
      vLng = vLng * 0.5 + (dx / dtm) * 0.5;
      vLat = vLat * 0.5 + (dy / dtm) * 0.5;
      px = e.clientX;
      py = e.clientY;
      lt = now;
      lastInteract = now;
      if (reduced) draw();
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false;
      if (root.hasPointerCapture(pid)) root.releasePointerCapture(pid);
      if (performance.now() - lt > 80) vLng = vLat = 0;
      lastInteract = performance.now();
      if (reduced) {
        vLng = vLat = 0;
        stop();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      const step = 15;
      if (e.key === "ArrowLeft") view.lng += step;
      else if (e.key === "ArrowRight") view.lng -= step;
      else if (e.key === "ArrowUp") view.lat = Math.min(60, view.lat + step);
      else if (e.key === "ArrowDown") view.lat = Math.max(-60, view.lat - step);
      else return;
      e.preventDefault();
      lastInteract = performance.now();
      draw();
    };
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerup", onUp);
    root.addEventListener("pointercancel", onUp);
    root.addEventListener("keydown", onKey);

    const ro = new ResizeObserver(resize);
    ro.observe(root);
    resize();
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !reduced) start();
      else stop();
    });
    io.observe(root);
    const onVis = () => (document.hidden ? stop() : !reduced && start());
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerup", onUp);
      root.removeEventListener("pointercancel", onUp);
      root.removeEventListener("keydown", onKey);
    };
    // markers and arcs are compared by value (markerKey, arcKey), so new arrays each render don't rebuild the globe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markerKey, arcKey, autoRotate, density, dotSize, dotColor, markerColor, arcColor, glow, showBack, draggable]);

  // With reduced motion the animation loop doesn't run, so jump straight to a new focus point.
  useEffect(() => {
    if (!focus || !window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    viewRef.current.lng = -focus[1];
    viewRef.current.lat = Math.max(-60, Math.min(60, focus[0]));
    drawRef.current();
  }, [focus?.[0], focus?.[1]]);

  return (
    <div
      ref={rootRef}
      className={className}
      role="group"
      aria-label={label}
      tabIndex={draggable ? 0 : undefined}
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "1",
        touchAction: draggable ? "pan-y" : undefined,
        cursor: draggable ? "grab" : undefined,
        userSelect: "none",
        ...style,
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
        {markers.map((m, i) =>
          m.label ? (
            <li
              key={i}
              ref={(el) => {
                labelsRef.current[i] = el;
              }}
              className={labelClassName}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                opacity: 0,
                pointerEvents: "none",
                whiteSpace: "nowrap",
                fontSize: 12,
                fontWeight: 600,
                lineHeight: 1,
                padding: "0 0 0 10px",
                marginTop: -6,
                color: "inherit",
              }}
            >
              {m.label}
            </li>
          ) : null,
        )}
      </ul>
    </div>
  );
}
