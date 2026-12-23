"use client";

import { useEffect, useRef } from "react";

type LiquidChromeProps = {
  className?: string;
  /** Tint of the metal (white = pure chrome). */
  tint?: string;
  /** Background color behind the blobs. */
  background?: string;
  /** Number of blobs (2–8). */
  count?: number;
  /** Flow speed (1 = default). */
  speed?: number;
  /** 0–1, oil-slick rainbow sheen on the metal. */
  iridescence?: number;
  /** A blob follows the cursor and merges with the rest. */
  followMouse?: boolean;
  /** Render resolution (0.3–1). Raymarching is heavy; 0.6 looks sharp and stays fast. */
  quality?: number;
};

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform int uCount;
uniform vec3 uMouse;   // x, y in scene units, z = presence 0..1
uniform vec3 uTint;
uniform vec3 uBg;
uniform float uIri;
out vec4 o;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float scene(vec3 p) {
  float d = 1e5;
  for (int i = 0; i < 8; i++) {
    if (i >= uCount) break;
    float fi = float(i);
    vec3 c = vec3(
      2.1 * sin(uTime * (0.31 + fi * 0.07) + fi * 2.1),
      1.1 * cos(uTime * (0.27 + fi * 0.05) + fi * 1.3),
      0.6 * sin(uTime * (0.19 + fi * 0.04) + fi * 3.7)
    );
    float r = 0.55 + 0.18 * sin(fi * 1.7);
    d = smin(d, length(p - c) - r, 0.55);
  }
  if (uMouse.z > 0.001) d = smin(d, length(p - vec3(uMouse.xy, 0.4)) - 0.45 * uMouse.z, 0.6);
  return d;
}

vec3 normalAt(vec3 p) {
  const vec2 e = vec2(0.0015, -0.0015);
  return normalize(e.xyy * scene(p + e.xyy) + e.yyx * scene(p + e.yyx) + e.yxy * scene(p + e.yxy) + e.xxx * scene(p + e.xxx));
}

// A made-up photo studio: dark floor, bright sky, and soft light strips. Chrome is all reflections.
vec3 env(vec3 d) {
  vec3 col = mix(vec3(0.03), vec3(0.85), smoothstep(-0.25, 0.6, d.y));
  col += vec3(1.6) * smoothstep(0.035, 0.0, abs(d.y - 0.35)) * smoothstep(0.2, 0.9, d.z + 0.6);
  col += vec3(1.2) * smoothstep(0.05, 0.0, abs(d.x - 0.55)) * smoothstep(-0.2, 0.5, d.y);
  col += vec3(0.9) * smoothstep(0.06, 0.0, abs(d.x + 0.7)) * smoothstep(-0.1, 0.4, d.y);
  col *= 0.75 + 0.25 * d.y;
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 ro = vec3(0.0, 0.0, 5.6);
  vec3 rd = normalize(vec3(uv, -1.55));

  float t = 0.0;
  float hit = -1.0;
  for (int i = 0; i < 72; i++) {
    vec3 p = ro + rd * t;
    float d = scene(p);
    if (d < 0.0015) { hit = t; break; }
    t += d;
    if (t > 11.0) break;
  }

  // Background: soft vignette of the chosen color.
  vec3 col = uBg * (1.0 - 0.55 * dot(uv, uv));
  if (hit > 0.0) {
    vec3 p = ro + rd * hit;
    vec3 n = normalAt(p);
    vec3 r = reflect(rd, n);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
    vec3 refl = env(r) * uTint;
    // Thin-film rainbow that shifts with viewing angle.
    vec3 iri = 0.5 + 0.5 * cos(6.2831 * (vec3(0.0, 0.33, 0.67) + dot(n, -rd) * 1.6 + uTime * 0.05));
    refl = mix(refl, refl * iri * 1.6, uIri * (0.35 + 0.65 * fres));
    col = refl + fres * 0.35;
  }
  col = col / (1.0 + col * 0.25);            // gentle tone map
  col = pow(col, vec3(0.4545));               // to sRGB
  o = vec4(col, 1.0);
}`;

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
// Background is given in sRGB; the shader works in linear light.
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

export default function LiquidChrome({
  className = "",
  tint = "#ffffff",
  background = "#0a0a12",
  count = 5,
  speed = 1,
  iridescence = 0.35,
  followMouse = true,
  quality = 0.6,
}: LiquidChromeProps) {
  const mountRef = useRef<HTMLDivElement>(null);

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
      console.warn("[LiquidChrome]", err);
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
    gl.uniform1i(u("uCount"), Math.max(2, Math.min(8, Math.round(count))));
    gl.uniform3fv(u("uTint"), toLinear(hexToRgb(tint)));
    gl.uniform3fv(u("uBg"), toLinear(hexToRgb(background)));
    gl.uniform1f(u("uIri"), Math.max(0, Math.min(1, iridescence)));

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0, z: 0, tz: 0 };
    let elapsed = 6;
    let W = 1;
    let H = 1;
    const render = () => {
      gl.uniform1f(uTime, elapsed * speed);
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.z);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 2) * Math.max(0.3, Math.min(1, quality));
      W = Math.max(1, mount.clientWidth);
      H = Math.max(1, mount.clientHeight);
      canvas.width = Math.max(1, Math.round(W * scale));
      canvas.height = Math.max(1, Math.round(H * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      render();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      mouse.tz = inside ? 1 : 0;
      // Screen -> the plane the blobs float in (matches the camera in the shader).
      const sx = (e.clientX - r.left - r.width / 2) / r.height;
      const sy = -(e.clientY - r.top - r.height / 2) / r.height;
      const k = (5.6 - 0.4) / 1.55;
      mouse.tx = sx * k;
      mouse.ty = sy * k;
    };
    if (followMouse && !reduced) window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      const f = Math.min(1, dt * 6);
      mouse.x += (mouse.tx - mouse.x) * f;
      mouse.y += (mouse.ty - mouse.y) * f;
      mouse.z += (mouse.tz - mouse.z) * Math.min(1, dt * 3);
      render();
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
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [tint, background, count, speed, iridescence, followMouse, quality]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
