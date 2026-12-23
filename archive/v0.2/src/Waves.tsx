"use client";

import { useEffect, useRef } from "react";

type WavesProps = {
  className?: string;
  /** Number of silk ribbons (max 24). */
  lines?: number;
  /** Ribbon color, or a list of colors spread across the ribbons (max 8). */
  colors?: string | string[];
  /** Wave height, in px. */
  amplitude?: number;
  /** Waves across the width (higher = choppier). */
  frequency?: number;
  /** Gap between ribbons, in px. */
  spacing?: number;
  /** Animation speed (1 = default). */
  speed?: number;
  /** Thickness of each ribbon's bright core, in px. */
  lineWidth?: number;
  /** Vertical position of the bundle, 0 (top) to 1 (bottom). */
  position?: number;
  /** Ribbons lift around the cursor (0 = off). */
  mouseInfluence?: number;
};

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;        // device px
uniform float uDpr;
uniform float uTime;
uniform int uLines;
uniform vec3 uColors[8];
uniform int uColorCount;
uniform float uAmp;       // css px
uniform float uFreq;
uniform float uSpacing;   // css px
uniform float uWidth;     // css px
uniform float uPos;
uniform vec3 uMouse;      // x, y css px (y down), strength 0..1
out vec4 o;

vec3 palette(float t) {
  float x = clamp(t, 0.0, 1.0) * float(uColorCount - 1);
  int i = int(floor(x));
  int j = min(i + 1, uColorCount - 1);
  return mix(uColors[i], uColors[j], fract(x));
}
// Height of ribbon k at x, plus its slope (to keep the line width even on steep parts).
vec2 ribbon(float x, float k, float W) {
  float kx = 6.2831 * uFreq / W;
  float ph = k * 0.33;
  float t = uTime;
  float y = 0.55 * sin(x * kx + t * 0.8 + ph)
          + 0.30 * sin(x * kx * 2.1 - t * 0.55 + ph * 1.7)
          + 0.20 * sin(x * kx * 0.47 + t * 0.33 - ph * 0.6);
  float dy = 0.55 * kx * cos(x * kx + t * 0.8 + ph)
           + 0.30 * kx * 2.1 * cos(x * kx * 2.1 - t * 0.55 + ph * 1.7)
           + 0.20 * kx * 0.47 * cos(x * kx * 0.47 + t * 0.33 - ph * 0.6);
  // Ribbons fan out toward the middle of the screen and pinch at the edges.
  float env = 0.55 + 0.45 * sin(3.14159 * x / W);
  return vec2(y, dy) * uAmp * env;
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr; // css px, y down
  float W = uRes.x / uDpr;
  float H = uRes.y / uDpr;
  float lift = uMouse.z * 60.0 * exp(-pow((px.x - uMouse.x) / 180.0, 2.0)) * exp(-pow((px.y - uMouse.y) / 260.0, 2.0));
  vec3 col = vec3(0.0);
  for (int i = 0; i < 24; i++) {
    if (i >= uLines) break;
    float k = float(i);
    float off = (k - float(uLines - 1) * 0.5) * uSpacing;
    vec2 r = ribbon(px.x, k, W);
    float y = H * uPos + off * (0.7 + 0.3 * sin(uTime * 0.3 + k)) + r.x - lift * (1.0 - abs(off) / (uSpacing * float(uLines)));
    float d = abs(px.y - y) / sqrt(1.0 + r.y * r.y);
    float t = float(i) / max(1.0, float(uLines - 1));
    vec3 c = palette(t);
    // Silk: a thin bright core, a soft body that shimmers along its length, and a wide faint glow.
    float core = exp(-pow(d / uWidth, 2.0));
    float body = exp(-pow(d / (uWidth * 6.0), 2.0)) * (0.25 + 0.2 * sin(px.x * 0.02 + uTime * 1.3 + k));
    float glow = exp(-d / (uWidth * 18.0)) * 0.08;
    // Ribbons in the middle of the bundle are brighter, the outer ones fade into depth.
    float depth = 1.0 - abs(t - 0.5) * 0.9;
    col += c * (core * 1.2 + body + glow) * depth;
  }
  col = 1.0 - exp(-col * 1.4); // soft tone map so overlaps glow instead of clipping
  float a = max(col.r, max(col.g, col.b));
  o = vec4(col, a);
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
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

export default function Waves({
  className = "",
  lines = 14,
  colors = ["#22d3ee", "#818cf8", "#e879f9"],
  amplitude = 70,
  frequency = 1.3,
  spacing = 9,
  speed = 1,
  lineWidth = 1.2,
  position = 0.5,
  mouseInfluence = 1,
}: WavesProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const palette = (Array.isArray(colors) ? colors : [colors]).slice(0, 8);
  const colorKey = palette.join("|");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    let prog: WebGLProgram;
    try {
      prog = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[Waves]", err);
      return;
    }
    mount.appendChild(canvas);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const list = colorKey.split("|");
    const flat = new Float32Array(24);
    list.forEach((c, i) => flat.set(hexToRgb(c), i * 3));
    gl.uniform3fv(u("uColors[0]"), flat);
    gl.uniform1i(u("uColorCount"), Math.max(1, list.length));
    gl.uniform1i(u("uLines"), Math.max(1, Math.min(24, Math.round(lines))));
    gl.uniform1f(u("uAmp"), amplitude);
    gl.uniform1f(u("uFreq"), frequency);
    gl.uniform1f(u("uSpacing"), spacing);
    gl.uniform1f(u("uWidth"), lineWidth);
    gl.uniform1f(u("uPos"), position);
    const uTime = u("uTime");
    const uMouse = u("uMouse");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let elapsed = 4;
    const mouse = { x: 0, y: 0, s: 0, t: 0 };
    const draw = () => {
      gl.uniform1f(uTime, elapsed * speed);
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.s);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(mount.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(mount.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uDpr"), dpr);
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.t = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= r.width && mouse.y <= r.height ? mouseInfluence : 0;
    };
    if (!reduced && mouseInfluence > 0) window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      mouse.s += (mouse.t - mouse.s) * Math.min(1, dt * 3);
      draw();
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

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [lines, colorKey, amplitude, frequency, spacing, speed, lineWidth, position, mouseInfluence]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
