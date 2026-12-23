"use client";

import { useEffect, useRef } from "react";

type StarfieldProps = {
  className?: string;
  /** Flight speed. 1 = cruising, 6+ = hyperspace. Changes ease in smoothly, so you can animate it (e.g. on hover). */
  speed?: number;
  /** Number of stars. */
  count?: number;
  /** Star color at cruising speed. */
  color?: string;
  /** Tint the streaks shift toward at warp speed. */
  warpColor?: string;
  /** Background color, or "transparent". */
  background?: string;
  /** Streak length multiplier (0 = dots only). */
  streak?: number;
};

// Each star is one instanced quad stretched between its current and previous screen position.
const VERT = `#version 300 es
in vec2 aCorner;      // (-1..1, 0..1) corner of the unit quad
in vec4 aStar;        // x, y spread; z0; hue seed
uniform float uTravel;
uniform float uSpeed;
uniform float uStreak;
uniform vec2 uRes;
uniform float uDpr;
out vec2 vLocal;
out float vBright;
out float vSeed;
vec2 project(vec3 p) {
  float f = max(uRes.x, uRes.y) * 0.5;
  return uRes * 0.5 + p.xy / p.z * f;
}
void main() {
  float z = fract(aStar.z - uTravel) * 0.98 + 0.02;
  float tail = min(1.0, z + 0.004 + uSpeed * 0.006 * uStreak);
  vec2 head = project(vec3(aStar.xy, z));
  vec2 back = project(vec3(aStar.xy, tail));
  float near = 1.0 - z;
  float width = (0.6 + near * 2.4) * uDpr * (1.0 + min(uSpeed, 8.0) * 0.06);
  vec2 dir = head - back;
  float len = max(length(dir), 0.001);
  vec2 t = dir / len;
  vec2 nrm = vec2(-t.y, t.x);
  // Capsule: from tail to head plus half a width of padding for the soft round ends.
  vec2 pos = mix(back - t * width, head + t * width, aCorner.y) + nrm * aCorner.x * width * 2.0;
  vLocal = vec2(aCorner.x * 2.0, aCorner.y);
  vBright = smoothstep(0.0, 0.3, near) * smoothstep(0.0, 0.08, z);
  vSeed = aStar.w;
  vec2 clip = pos / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec2 vLocal;
in float vBright;
in float vSeed;
uniform vec3 uColor;
uniform vec3 uWarp;
uniform float uWarpMix;
out vec4 o;
void main() {
  float across = abs(vLocal.x);
  float core = exp(-across * across * 8.0);
  float glow = exp(-across * 2.5) * 0.35;
  // Brighter toward the head of the streak.
  float along = mix(0.25, 1.0, vLocal.y);
  vec3 tint = mix(uColor, mix(uWarp, uWarp.bgr, vSeed * 0.5), uWarpMix * (0.5 + 0.5 * vSeed));
  vec3 col = mix(tint, vec3(1.0), core * 0.6) * (core + glow) * along * vBright;
  o = vec4(col, max(col.r, max(col.g, col.b)));
}`;

// Hyperspace glow: a soft tunnel of light that blooms with speed.
const GLOW_VERT = `#version 300 es
in vec2 aCorner;
out vec2 vUv;
void main() { vUv = aCorner; gl_Position = vec4(aCorner, 0.0, 1.0); }`;
const GLOW_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform vec2 uRes;
uniform vec3 uWarp;
uniform float uAmount;
out vec4 o;
void main() {
  vec2 p = vUv * vec2(uRes.x / uRes.y, 1.0);
  float r = length(p);
  float ring = exp(-pow((r - 0.9) * 2.2, 2.0)) * 0.5 + exp(-r * 3.0) * 0.6;
  vec3 col = uWarp * ring * uAmount;
  o = vec4(col, max(col.r, max(col.g, col.b)));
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
  gl.bindAttribLocation(p, 0, "aCorner");
  gl.bindAttribLocation(p, 1, "aStar");
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

export default function Starfield({
  className = "",
  speed = 1,
  count = 1500,
  color = "#ffffff",
  warpColor = "#6d7dff",
  background = "#000000",
  streak = 1,
}: StarfieldProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  // Speed lives in a ref so changing it eases the flight instead of restarting the field.
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const transparent = background === "transparent";
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false, alpha: transparent });
    if (!gl) return;
    let prog: WebGLProgram;
    let glowProg: WebGLProgram;
    try {
      prog = createProgram(gl, VERT, FRAG);
      glowProg = createProgram(gl, GLOW_VERT, GLOW_FRAG);
    } catch (err) {
      console.warn("[Starfield]", err);
      return;
    }
    mount.appendChild(canvas);

    const n = Math.max(1, Math.round(count));
    const stars = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      stars[i * 4] = (Math.random() * 2 - 1) * 1.6;
      stars[i * 4 + 1] = (Math.random() * 2 - 1) * 1.6;
      stars[i * 4 + 2] = Math.random();
      stars[i * 4 + 3] = Math.random();
    }
    const cornerBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
    const starBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    gl.bufferData(gl.ARRAY_BUFFER, stars, gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, starBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(1, 1);
    const glowBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, glowBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const glowVao = gl.createVertexArray();
    gl.bindVertexArray(glowVao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const u = (name: string) => gl.getUniformLocation(prog, name);
    const gu = (name: string) => gl.getUniformLocation(glowProg, name);
    const warp = hexToRgb(warpColor);
    gl.useProgram(prog);
    gl.uniform3fv(u("uColor"), hexToRgb(color));
    gl.uniform3fv(u("uWarp"), warp);
    gl.uniform1f(u("uStreak"), streak);
    gl.useProgram(glowProg);
    gl.uniform3fv(gu("uWarp"), warp);
    const bg = transparent ? [0, 0, 0, 0] : [...hexToRgb(background), 1];

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 1;
    let H = 1;
    let travel = 0;
    let current = reduced ? 0 : speedRef.current;

    const draw = (dt: number) => {
      const target = reduced ? 0 : speedRef.current;
      current += (target - current) * Math.min(1, dt * 2.2);
      travel += current * 0.09 * dt;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(bg[0], bg[1], bg[2], bg[3]);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const warpMix = Math.min(1, Math.max(0, (current - 1.5) / 5));
      if (warpMix > 0.01) {
        gl.useProgram(glowProg);
        gl.uniform1f(gu("uAmount"), warpMix * 0.45);
        gl.bindVertexArray(glowVao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.useProgram(prog);
      gl.uniform1f(u("uTravel"), travel);
      gl.uniform1f(u("uSpeed"), current);
      gl.uniform1f(u("uWarpMix"), warpMix);
      gl.bindVertexArray(vao);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      gl.bindVertexArray(null);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, mount.clientWidth);
      H = Math.max(1, mount.clientHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.useProgram(prog);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uDpr"), dpr);
      gl.useProgram(glowProg);
      gl.uniform2f(gu("uRes"), canvas.width, canvas.height);
      draw(0);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      draw(dt);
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
      [cornerBuf, starBuf, glowBuf].forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(vao);
      gl.deleteVertexArray(glowVao);
      gl.deleteProgram(prog);
      gl.deleteProgram(glowProg);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [count, color, warpColor, background, streak]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
