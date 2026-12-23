"use client";

import { useEffect, useRef } from "react";

type AuroraProps = {
  className?: string;
  /** Three band colors, back to front. */
  colors?: [string, string, string];
  /** Flow speed (1 = default). */
  speed?: number;
  /** Brightness of the bands (1 = default). */
  intensity?: number;
};

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uIntensity;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
out vec4 o;

float hash(vec2 p) {
  p = fract(p * vec2(127.31, 311.73));
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.07; a *= 0.5; }
  return v;
}
// One curtain of light: a wavy lower edge with light hanging up from it, broken into rays.
vec3 curtain(vec2 uv, float t, float seed, float base, vec3 col) {
  float x = uv.x;
  float edge = base
    + 0.10 * sin(x * 1.9 + t * 0.5 + seed * 3.0)
    + 0.20 * (fbm(vec2(x * 1.2 + seed * 7.0, t * 0.12)) - 0.5);
  float d = uv.y - edge;
  float body = d > 0.0 ? exp(-d * 3.2) : exp(d * 26.0);
  float rays = 0.45 + 0.55 * fbm(vec2(x * 16.0 + seed * 13.0, t * 0.35));
  float shimmer = 0.8 + 0.2 * sin(t * 1.4 + x * 5.0 + seed);
  return col * body * rays * shimmer;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  uv.x *= uRes.x / uRes.y;
  float t = uTime;
  vec3 c = curtain(uv, t, 0.0, 0.52, uC0)
         + curtain(uv, t * 1.1, 1.7, 0.42, uC1) * 0.9
         + curtain(uv, t * 0.9, 3.3, 0.62, uC2) * 0.8;
  c = 1.0 - exp(-c * 1.5 * uIntensity); // soft tone map so overlaps glow instead of clipping
  float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
  o = vec4(c, a); // premultiplied: transparent where there is no light
}`;

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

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

export default function Aurora({
  className = "",
  colors = ["#3cffa0", "#4f8cff", "#b45cff"],
  speed = 1,
  intensity = 1,
}: AuroraProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [c0, c1, c2] = colors;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    mount.appendChild(canvas);

    let program: WebGLProgram;
    try {
      program = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[Aurora]", err);
      canvas.remove();
      return;
    }
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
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
    gl.uniform1f(u("uIntensity"), intensity);
    gl.uniform3fv(u("uC0"), hexToRgb(c0));
    gl.uniform3fv(u("uC1"), hexToRgb(c1));
    gl.uniform3fv(u("uC2"), hexToRgb(c2));

    const render = (seconds: number) => {
      gl.uniform1f(uTime, seconds * speed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resize = () => {
      // Aurora is soft, so render it at a lower resolution: cheaper and just as smooth.
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * 0.75;
      canvas.width = Math.max(1, Math.round(mount.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(mount.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      if (reduced) render(12);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    let raf = 0;
    let running = false;
    let elapsed = 12; // start mid-flow so the first frame already looks full
    let last = 0;
    const tick = (now: number) => {
      elapsed += last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      render(elapsed);
      raf = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running || reduced) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(mount);
    if (reduced) render(12);

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [c0, c1, c2, speed, intensity]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
