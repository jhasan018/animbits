"use client";

import { useEffect, useRef } from "react";

type MeshGradientProps = {
  className?: string;
  /** Four colors that drift around and blend into each other. */
  colors?: [string, string, string, string];
  /** Drift speed (1 = default). */
  speed?: number;
  /** How much the color field swirls (0 = none). */
  warp?: number;
  /** Film grain amount (0 = none). Grain hides color banding. */
  grain?: number;
};

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uWarp;
uniform float uGrain;
uniform vec3 uC[4];
out vec4 o;

float hash(vec2 p) {
  p = fract(p * vec2(443.897, 441.423));
  p += dot(p, p.yx + 19.19);
  return fract((p.x + p.y) * p.x);
}
void main() {
  float aspect = uRes.x / uRes.y;
  vec2 p = gl_FragCoord.xy / uRes;
  p.x *= aspect;
  float t = uTime;
  // Gentle swirl so the blends bend instead of staying perfectly round.
  p += uWarp * 0.12 * vec2(sin(p.y * 3.1 + t * 0.7), cos(p.x * 2.7 - t * 0.6));
  p += uWarp * 0.05 * vec2(sin(p.y * 7.3 - t * 1.1), cos(p.x * 6.1 + t * 0.9));

  vec3 col = vec3(0.0);
  float total = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    // Each color wanders on its own slow Lissajous path.
    vec2 c = vec2(
      aspect * (0.5 + 0.38 * sin(t * (0.21 + fi * 0.07) + fi * 1.9)),
      0.5 + 0.38 * cos(t * (0.17 + fi * 0.05) + fi * 2.6)
    );
    vec2 d = p - c;
    // Smooth bell-shaped falloff: no hard centers, colors stay distinct.
    float w = exp(-dot(d, d) * 9.0) + 1e-4;
    col += uC[i] * w;
    total += w;
  }
  col /= total;
  col += (hash(gl_FragCoord.xy + fract(t) * 100.0) - 0.5) * 0.05 * uGrain;
  o = vec4(col, 1.0);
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

export default function MeshGradient({
  className = "",
  colors = ["#ff7a59", "#ffcf5a", "#5b8cff", "#a259ff"],
  speed = 1,
  warp = 1,
  grain = 1,
}: MeshGradientProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const colorKey = colors.join("|");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) return;
    mount.appendChild(canvas);

    let program: WebGLProgram;
    try {
      program = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[MeshGradient]", err);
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
    gl.uniform1f(u("uWarp"), warp);
    gl.uniform1f(u("uGrain"), grain);
    const palette = colorKey.split("|");
    const flat = new Float32Array(12);
    for (let i = 0; i < 4; i++) flat.set(hexToRgb(palette[i] ?? palette[0]), i * 3);
    gl.uniform3fv(u("uC[0]"), flat);

    const render = (seconds: number) => {
      gl.uniform1f(uTime, seconds * speed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resize = () => {
      // A soft gradient doesn't need full resolution.
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * 0.5;
      canvas.width = Math.max(1, Math.round(mount.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(mount.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      if (reduced) render(8);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    let raf = 0;
    let running = false;
    let elapsed = 8;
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
    if (reduced) render(8);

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
  }, [colorKey, speed, warp, grain]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
