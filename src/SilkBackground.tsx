"use client";

import { useEffect, useRef } from "react";
import { usePerformanceTier } from "./lib/performance";

type SilkBackgroundProps = {
  className?: string;
  /** Three colors: the deepest folds, the cloth itself, and the sheen on the ridges. */
  colors?: [string, string, string];
  /** Flow speed (1 = default, 0 = still). */
  speed?: number;
  /** How large the folds are. Smaller numbers give bigger, slower drapes (0.5–3). */
  scale?: number;
  /** 0–1, strength of the satin shine. */
  sheen?: number;
  /** 0–1, film grain on top, which also hides color banding. */
  grain?: number;
  /** Direction the light comes from, in degrees (0 = from the right, 90 = from the top). */
  lightAngle?: number;
  /** The cloth ripples away from the cursor. */
  followMouse?: boolean;
  /** Render resolution (0.3–1). The cloth is soft, so 0.5 looks the same as 1 at a quarter of the cost. */
  quality?: number;
  /** Force the light version ("low": half resolution, 30 fps) or the full one. Detected when left out. */
  tier?: "high" | "low";
};

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uScale;
uniform vec3 uMouse;   // x, y in uv units, z = strength 0..1
uniform vec3 uDeep;
uniform vec3 uCloth;
uniform vec3 uShine;
uniform float uSheen;
uniform float uGrain;
uniform vec2 uLight;
out vec4 o;

// Height of the cloth. Two layers of folds, each bent by the other, so the drapes never repeat.
float cloth(vec2 p) {
  float t = uTime * 0.12;
  vec2 q = p * uScale * 2.6;
  q += 0.55 * vec2(sin(q.y * 0.85 + t * 1.7), cos(q.x * 0.65 - t * 1.3));
  q += 0.25 * vec2(sin(q.y * 1.9 - t * 2.3 + 1.7), cos(q.x * 2.2 + t * 1.1));
  float h = sin(q.x * 1.15 + sin(q.y * 0.7 + t) * 1.6 + t * 1.4) * 0.55;
  h += sin(q.x * 0.45 - q.y * 1.25 + t * 0.9) * 0.32;
  h += sin(q.y * 2.3 + q.x * 0.35 - t * 1.6) * 0.12;
  h += sin(q.x * 3.6 - q.y * 1.2 + h * 2.0 + t * 1.9) * 0.05;   // fine creases
  if (uMouse.z > 0.001) {
    float d = length(p - uMouse.xy);
    h += uMouse.z * 0.16 * exp(-d * d * 10.0) * sin(d * 18.0 - uTime * 2.5);
  }
  return h;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float e = 1.5 / uRes.y;
  float h = cloth(uv);
  vec3 n = normalize(vec3(cloth(uv - vec2(e, 0.0)) - cloth(uv + vec2(e, 0.0)), cloth(uv - vec2(0.0, e)) - cloth(uv + vec2(0.0, e)), 9.0 * e * uScale));
  vec3 L = normalize(vec3(uLight, 0.8));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float diff = clamp(dot(n, L) * 0.6 + 0.45, 0.0, 1.0);
  // Satin: a broad soft shine plus a narrow bright one along the ridges.
  vec3 H = normalize(L + V);
  float spec = pow(max(dot(n, H), 0.0), 70.0);
  float broad = pow(diff, 5.0);
  float occl = smoothstep(-0.9, 0.7, h);           // valleys stay dark
  vec3 col = mix(uDeep, uCloth, diff * occl);
  col += uShine * (broad * 0.4 + spec * 1.5) * uSheen * occl;
  col *= 1.0 - 0.35 * dot(uv * 0.8, uv * 0.8);      // soft vignette
  col = pow(max(col, 0.0), vec3(0.4545));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) * uGrain * 0.06;
  o = vec4(col, 1.0);
}`;

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
const toLinear = (c: [number, number, number]) => c.map((v) => Math.pow(v, 2.2)) as [number, number, number];

function createProgram(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const make = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader error");
    return s;
  };
  const v = make(gl.VERTEX_SHADER, vs);
  const f = make(gl.FRAGMENT_SHADER, fs);
  const p = gl.createProgram()!;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

/**
 * Flowing satin cloth behind a hero, drawn on the GPU in your colors.
 * Fills its nearest positioned parent; put it first inside a `position: relative` section.
 * Without WebGL, or before it starts, the same colors show as a still gradient.
 */
export default function SilkBackground({
  className = "",
  colors = ["#0a0805", "#4a3406", "#f2b705"],
  speed = 1,
  scale = 1.4,
  sheen = 0.8,
  grain = 0.5,
  lightAngle = 120,
  followMouse = true,
  quality = 0.5,
  tier,
}: SilkBackgroundProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const perf = usePerformanceTier(tier);
  const [deep, cloth, shine] = colors;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;display:block;width:100%;height:100%;opacity:0;transition:opacity .8s ease";
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    mount.appendChild(canvas);
    let program: WebGLProgram;
    try {
      program = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[SilkBackground]", err);
      canvas.remove();
      return;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);
    const u = (n: string) => gl.getUniformLocation(program, n);
    const uRes = u("uRes");
    const uTime = u("uTime");
    const uMouse = u("uMouse");
    gl.uniform3fv(u("uDeep"), toLinear(hexToRgb(deep)));
    gl.uniform3fv(u("uCloth"), toLinear(hexToRgb(cloth)));
    gl.uniform3fv(u("uShine"), toLinear(hexToRgb(shine)));
    gl.uniform1f(u("uSheen"), Math.max(0, Math.min(1, sheen)));
    gl.uniform1f(u("uGrain"), Math.max(0, Math.min(1, grain)));
    gl.uniform1f(u("uScale"), Math.max(0.5, Math.min(3, scale)));
    const a = (lightAngle * Math.PI) / 180;
    gl.uniform2f(u("uLight"), Math.cos(a), Math.sin(a));

    const low = perf === "low";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const still = reduced || speed === 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, z: 0, tz: 0 };
    let elapsed = 20;
    const render = () => {
      gl.uniform1f(uTime, elapsed * speed);
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.z);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const resize = () => {
      const q = Math.max(0.3, Math.min(1, quality)) * (low ? 0.6 : 1);
      const scaleRes = Math.min(window.devicePixelRatio || 1, 2) * q;
      canvas.width = Math.max(1, Math.round(mount.clientWidth * scaleRes));
      canvas.height = Math.max(1, Math.round(mount.clientHeight * scaleRes));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();
    requestAnimationFrame(() => (canvas.style.opacity = "1"));

    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      mouse.tz = inside ? 1 : 0;
      mouse.tx = (e.clientX - r.left - r.width / 2) / r.height;
      mouse.ty = -(e.clientY - r.top - r.height / 2) / r.height;
    };
    const onLeave = () => (mouse.tz = 0);
    if (followMouse && !still) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerleave", onLeave);
    }

    let raf = 0;
    let running = false;
    let visible = false;
    let last = 0;
    let acc = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      const f = Math.min(1, dt * 4);
      mouse.x += (mouse.tx - mouse.x) * f;
      mouse.y += (mouse.ty - mouse.y) * f;
      mouse.z += (mouse.tz - mouse.z) * Math.min(1, dt * 2);
      // Light version: draw every other frame.
      acc += dt;
      if (low && acc < 1 / 31) return;
      acc = 0;
      render();
    };
    const start = () => {
      if (running || still || !visible || document.hidden) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(mount);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [deep, cloth, shine, speed, scale, sheen, grain, lightAngle, followMouse, quality, perf]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        background: `radial-gradient(120% 90% at 30% 20%, ${shine}55 0%, ${cloth} 35%, ${deep} 80%)`,
      }}
    />
  );
}
