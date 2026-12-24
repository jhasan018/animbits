"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type PanoHotspot = {
  /** Direction in degrees: yaw 0 is the image centre, positive to the right; pitch positive is up. */
  yaw: number;
  pitch: number;
  label: string;
  /** Extra text in the bubble. */
  text?: ReactNode;
  onClick?: () => void;
};

type PanoramaViewerProps = {
  /** An equirectangular 360° image (2:1), same-origin or served with CORS. */
  src: string;
  alt: string;
  /** Starting view, degrees. */
  yaw?: number;
  pitch?: number;
  /** Starting field of view, degrees (smaller is more zoomed in). */
  fov?: number;
  /** Turn slowly until someone drags; degrees per second (0 to switch off). */
  autoRotate?: number;
  hotspots?: PanoHotspot[];
  height?: string;
  className?: string;
  style?: CSSProperties;
  labels?: { hint?: string; zoomIn?: string; zoomOut?: string; fullscreen?: string };
};

const VS = `attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}`;
const FS = `precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,tf,asp;
void main(){
  vec3 d=normalize(vec3(v.x*tf*asp,v.y*tf,-1.));
  float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);
  float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
  float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));
  gl_FragColor=texture2D(t,vec2(fract(.5+lon/6.2831853),.5-lat/3.1415927));
}`;

/**
 * A 360° room viewer: drag (or swipe) to look around, pinch or use the buttons to zoom, and tap hotspots for
 * details. It turns slowly until someone touches it, and stands still with reduced motion.
 */
export default function PanoramaViewer({
  src,
  alt,
  yaw = 0,
  pitch = 0,
  fov = 80,
  autoRotate = 4,
  hotspots = [],
  height = "min(78vh, 640px)",
  className = "",
  style,
  labels = {},
}: PanoramaViewerProps) {
  const L = { hint: "Drag to look around", zoomIn: "Zoom in", zoomOut: "Zoom out", fullscreen: "Full screen", ...labels };
  const rootRef = useRef<HTMLDivElement>(null);
  const cvRef = useRef<HTMLCanvasElement>(null);
  const spotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const view = useRef({ yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180, fov, vy: 0, vp: 0, idleAt: 0, touched: false });
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const [hint, setHint] = useState(true);

  useEffect(() => {
    const cv = cvRef.current, root = rootRef.current;
    if (!cv || !root) return;
    const gl = cv.getContext("webgl", { antialias: false });
    if (!gl) return setFailed(true);
    const sh = (k: number, s: string) => {
      const o = gl.createShader(k)!;
      gl.shaderSource(o, s);
      gl.compileShader(o);
      return o;
    };
    const pr = gl.createProgram()!;
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    gl.useProgram(pr);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(pr, n);
    const uy = u("yaw"), upi = u("pitch"), ut = u("tf"), ua = u("asp");
    let ready = false, raf = 0, last = performance.now(), visible = true;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        ready = true;
      } catch {
        setFailed(true);
      }
    };
    img.onerror = () => setFailed(true);
    img.src = src;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
      gl.viewport(0, 0, cv.width, cv.height);
    };
    size();
    const ro = new ResizeObserver(size);
    ro.observe(cv);

    // Place hotspots: project their direction onto the screen.
    const place = () => {
      const V = view.current, W = cv.clientWidth, H = cv.clientHeight, tf = Math.tan(((V.fov * Math.PI) / 180) / 2), asp = W / H;
      hotspots.forEach((h, i) => {
        const el = spotRefs.current[i];
        if (!el) return;
        const ya = (h.yaw * Math.PI) / 180 - V.yaw, pa = (h.pitch * Math.PI) / 180;
        // direction in world, then into camera space (inverse of the shader's rotation)
        let x = Math.sin(ya) * Math.cos(pa), y = Math.sin(pa), z = -Math.cos(ya) * Math.cos(pa);
        const cp = Math.cos(-V.pitch), sp = Math.sin(-V.pitch);
        [y, z] = [y * cp + z * sp, -y * sp + z * cp];
        if (z >= -0.05) {
          el.style.visibility = "hidden";
          return;
        }
        const sx = x / -z / (tf * asp), sy = y / -z / tf;
        el.style.visibility = Math.abs(sx) < 1.2 && Math.abs(sy) < 1.2 ? "visible" : "hidden";
        el.style.transform = `translate(${((sx + 1) / 2) * W}px, ${((1 - sy) / 2) * H}px)`;
      });
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || !ready) return;
      const V = view.current;
      if (!drag) {
        V.yaw += V.vy * dt;
        V.pitch += V.vp * dt;
        V.vy *= Math.pow(0.04, dt);
        V.vp *= Math.pow(0.04, dt);
        if (!reduced && autoRotate && now - V.idleAt > 3500) V.yaw += ((autoRotate * Math.PI) / 180) * dt;
      }
      V.pitch = Math.max(-1.35, Math.min(1.35, V.pitch));
      gl.uniform1f(uy, V.yaw);
      gl.uniform1f(upi, V.pitch);
      gl.uniform1f(ut, Math.tan(((V.fov * Math.PI) / 180) / 2));
      gl.uniform1f(ua, cv.width / cv.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      place();
    };
    raf = requestAnimationFrame(tick);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(root);

    // Drag to look around (with a fling), pinch to zoom.
    let drag: { x: number; y: number; t: number } | null = null;
    const pts = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button")) return;
      cv.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      drag = { x: e.clientX, y: e.clientY, t: performance.now() };
      view.current.vy = view.current.vp = 0;
      view.current.idleAt = performance.now();
      setHint(false);
    };
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const V = view.current;
      if (pts.size === 2) {
        const [a, b2] = [...pts.values()];
        const d = Math.hypot(a.x - b2.x, a.y - b2.y);
        if (pinch) V.fov = Math.max(35, Math.min(100, V.fov * (pinch / d)));
        pinch = d;
        return;
      }
      if (!drag) return;
      const k = ((V.fov * Math.PI) / 180) / cv.clientHeight;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
      V.yaw -= dx * k;
      V.pitch += dy * k;
      V.vy = (-dx * k) / dt;
      V.vp = (dy * k) / dt;
      drag = { x: e.clientX, y: e.clientY, t: now };
      V.idleAt = now;
    };
    const up = (e: PointerEvent) => {
      pts.delete(e.pointerId);
      if (pts.size < 2) pinch = 0;
      if (!pts.size) {
        if (drag && performance.now() - drag.t > 80) view.current.vy = view.current.vp = 0;
        drag = null;
        view.current.idleAt = performance.now();
      }
    };
    const wheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return; // let the page scroll; Ctrl/⌘ + scroll zooms
      e.preventDefault();
      view.current.fov = Math.max(35, Math.min(100, view.current.fov + e.deltaY * 0.05));
      view.current.idleAt = performance.now();
    };
    const key = (e: KeyboardEvent) => {
      const V = view.current, s = 0.12;
      if (e.key === "ArrowLeft") V.yaw -= s;
      else if (e.key === "ArrowRight") V.yaw += s;
      else if (e.key === "ArrowUp") V.pitch += s;
      else if (e.key === "ArrowDown") V.pitch -= s;
      else if (e.key === "+" || e.key === "=") V.fov = Math.max(35, V.fov - 6);
      else if (e.key === "-") V.fov = Math.min(100, V.fov + 6);
      else return;
      e.preventDefault();
      V.idleAt = performance.now();
      setHint(false);
    };
    cv.addEventListener("pointerdown", down);
    cv.addEventListener("pointermove", move);
    cv.addEventListener("pointerup", up);
    cv.addEventListener("pointercancel", up);
    cv.addEventListener("wheel", wheel, { passive: false });
    cv.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", up);
      cv.removeEventListener("wheel", wheel);
      cv.removeEventListener("keydown", key);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  const zoom = (d: number) => {
    view.current.fov = Math.max(35, Math.min(100, view.current.fov + d));
    view.current.idleAt = performance.now();
  };

  return (
    <div ref={rootRef} className={className} data-ab-pano="" style={{ height, ...style }}>
      <style href="animbits-panorama" precedence="animbits">
        {`[data-ab-pano]{position:relative;overflow:hidden;border-radius:16px;background:#111;color:#fff;touch-action:none}
[data-ab-pano] canvas{display:block;width:100%;height:100%;cursor:grab;outline:none}
[data-ab-pano] canvas:active{cursor:grabbing}
[data-ab-pano] canvas:focus-visible{box-shadow:inset 0 0 0 3px #fff}
[data-ab-pano] .ab-pano-fallback{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
[data-ab-pano] .ab-pano-spot{all:unset;position:absolute;left:0;top:0;width:0;height:0;cursor:pointer;z-index:2}
[data-ab-pano] .ab-pano-spot>i{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.95);box-shadow:0 0 0 6px rgba(255,255,255,.25),0 4px 14px rgba(0,0,0,.4);animation:ab-pano-pulse 2.2s ease-in-out infinite}
[data-ab-pano] .ab-pano-spot>i::after{content:"+";position:absolute;inset:0;display:grid;place-items:center;color:#111;font:700 18px/1 system-ui,sans-serif;transition:transform .3s}
[data-ab-pano] .ab-pano-spot[aria-expanded=true]>i::after{transform:rotate(45deg)}
[data-ab-pano] .ab-pano-spot:focus-visible>i{outline:2px solid #fff;outline-offset:4px}
@keyframes ab-pano-pulse{50%{box-shadow:0 0 0 12px rgba(255,255,255,.08),0 4px 14px rgba(0,0,0,.4)}}
[data-ab-pano] .ab-pano-bubble{position:absolute;left:22px;top:-18px;width:max-content;max-width:220px;padding:10px 13px;border-radius:12px;background:rgba(255,255,255,.96);color:#111;font:13px/1.4 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.3);animation:ab-pano-in .25s ease}
[data-ab-pano] .ab-pano-bubble b{display:block;font-size:14px}
@keyframes ab-pano-in{from{opacity:0;transform:translateX(-6px)}}
[data-ab-pano] .ab-pano-ui{position:absolute;right:12px;bottom:12px;display:flex;gap:6px;z-index:3}
[data-ab-pano] .ab-pano-ui button{all:unset;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(0,0,0,.45);backdrop-filter:blur(8px);cursor:pointer;font:600 18px/1 system-ui,sans-serif}
[data-ab-pano] .ab-pano-ui button:hover{background:rgba(0,0,0,.7)}
[data-ab-pano] .ab-pano-ui button:focus-visible{outline:2px solid #fff}
[data-ab-pano] .ab-pano-hint{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);padding:8px 14px;border-radius:99px;background:rgba(0,0,0,.5);backdrop-filter:blur(8px);font:600 13px/1 system-ui,sans-serif;display:flex;gap:8px;align-items:center;pointer-events:none;transition:opacity .4s;z-index:3}
[data-ab-pano] .ab-pano-hint svg{animation:ab-pano-swipe 1.8s ease-in-out infinite}
@keyframes ab-pano-swipe{50%{transform:translateX(8px)}}
@media (prefers-reduced-motion:reduce){[data-ab-pano] .ab-pano-spot>i,[data-ab-pano] .ab-pano-hint svg{animation:none}}`}
      </style>
      {failed ? <img className="ab-pano-fallback" src={src} alt={alt} /> : null}
      <canvas ref={cvRef} role="img" aria-label={`${alt}. ${L.hint}; arrow keys work too.`} tabIndex={0} hidden={failed} />
      {!failed
        ? hotspots.map((h, i) => (
            <button
              key={i}
              ref={(el) => {
                spotRefs.current[i] = el;
              }}
              type="button"
              className="ab-pano-spot"
              aria-label={h.label}
              aria-expanded={open === i}
              style={{ visibility: "hidden" }}
              onClick={() => {
                setOpen(open === i ? null : i);
                h.onClick?.();
              }}
            >
              <i aria-hidden="true" />
              {open === i ? (
                <span className="ab-pano-bubble" role="status">
                  <b>{h.label}</b>
                  {h.text}
                </span>
              ) : null}
            </button>
          ))
        : null}
      <div className="ab-pano-ui">
        <button type="button" aria-label={L.zoomIn} onClick={() => zoom(-10)}>+</button>
        <button type="button" aria-label={L.zoomOut} onClick={() => zoom(10)}>−</button>
        <button
          type="button"
          aria-label={L.fullscreen}
          onClick={() => {
            const el = rootRef.current;
            if (!el) return;
            if (document.fullscreenElement) document.exitFullscreen();
            else el.requestFullscreen?.();
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" /></svg>
        </button>
      </div>
      {!failed ? (
        <div className="ab-pano-hint" style={{ opacity: hint ? 1 : 0 }} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 12h12M16 8l4 4-4 4M4 8v8" /></svg>
          {L.hint}
        </div>
      ) : null}
    </div>
  );
}
