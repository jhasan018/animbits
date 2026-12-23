"use client";

import { useEffect, useRef, useState } from "react";

type CursorTrailProps = {
  /** Trail color. Pass two colors to fade from tail to head. */
  color?: string | [string, string];
  /** Thickness at the head of the trail, in px. */
  width?: number;
  /** Number of points in the ribbon: more = longer trail. */
  length?: number;
  /** 0–1, how tightly each point follows the one ahead (lower = longer, lazier ribbon). */
  smoothing?: number;
  /** Shed glowing sparks from the head when moving fast. */
  sparks?: boolean;
  zIndex?: number;
};

const RIBBON_VERT = `#version 300 es
in vec2 aPos;     // device px
in vec2 aInfo;    // across (-1..1), t (0 tail .. 1 head)
uniform vec2 uRes;
out vec2 vInfo;
void main() {
  vInfo = aInfo;
  vec2 c = aPos / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

// Neon tube: white-hot core, colored body, wide soft glow. The geometry is 4x wider than the core.
const RIBBON_FRAG = `#version 300 es
precision mediump float;
in vec2 vInfo;
uniform vec3 uTail;
uniform vec3 uHead;
out vec4 o;
void main() {
  float a = abs(vInfo.x) * 2.6;
  float t = vInfo.y;
  vec3 c = mix(uTail, uHead, t);
  float core = exp(-a * a * 2.5);
  float glow = exp(-a * 1.2) * 0.7;
  vec3 col = (mix(c, vec3(1.0), core * 0.7) * core + c * glow) * smoothstep(0.0, 0.35, t);
  o = vec4(col, max(col.r, max(col.g, col.b)));
}`;

const SPARK_VERT = `#version 300 es
in vec2 aPos;
in vec2 aInfo;   // life (1..0), seed
uniform vec2 uRes;
uniform float uDpr;
out float vLife;
void main() {
  vLife = aInfo.x;
  vec2 c = aPos / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
  gl_PointSize = (1.5 + 3.0 * aInfo.x * aInfo.y) * uDpr;
}`;

const SPARK_FRAG = `#version 300 es
precision mediump float;
in float vLife;
uniform vec3 uHead;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vLife;
  vec3 col = mix(uHead, vec3(1.0), 0.5 * vLife) * a;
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
  gl.bindAttribLocation(p, 1, "aInfo");
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

const MAX_SPARKS = 160;

export default function CursorTrail({
  color = ["#22d3ee", "#a78bfa"],
  width = 10,
  length = 28,
  smoothing = 0.4,
  sparks = true,
  zIndex = 9998,
}: CursorTrailProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [tailColor, headColor] = Array.isArray(color) ? color : [color, color];

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasMouse = window.matchMedia("(any-pointer: fine)").matches;
    setEnabled(!reduced && hasMouse);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true });
    if (!gl) return;
    let ribbonProg: WebGLProgram;
    let sparkProg: WebGLProgram;
    try {
      ribbonProg = createProgram(gl, RIBBON_VERT, RIBBON_FRAG);
      sparkProg = createProgram(gl, SPARK_VERT, SPARK_FRAG);
    } catch (err) {
      console.warn("[CursorTrail]", err);
      return;
    }
    const n = Math.max(3, Math.round(length));
    const pts = Array.from({ length: n }, () => ({ x: 0, y: 0 }));
    const ribbonData = new Float32Array(n * 2 * 4);
    const sparkData = new Float32Array(MAX_SPARKS * 4);
    const sparkList: { x: number; y: number; vx: number; vy: number; life: number; seed: number }[] = [];

    const mkVao = (bytes: number) => {
      const vao = gl.createVertexArray()!;
      const buf = gl.createBuffer()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
      gl.bindVertexArray(null);
      return { vao, buf };
    };
    const ribbon = mkVao(ribbonData.byteLength);
    const spark = mkVao(sparkData.byteLength);

    const tail = hexToRgb(tailColor);
    const head = hexToRgb(headColor);
    gl.useProgram(ribbonProg);
    gl.uniform3fv(gl.getUniformLocation(ribbonProg, "uTail"), tail);
    gl.uniform3fv(gl.getUniformLocation(ribbonProg, "uHead"), head);
    gl.useProgram(sparkProg);
    gl.uniform3fv(gl.getUniformLocation(sparkProg, "uHead"), head);

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(ribbonProg);
      gl.uniform2f(gl.getUniformLocation(ribbonProg, "uRes"), canvas.width, canvas.height);
      gl.useProgram(sparkProg);
      gl.uniform2f(gl.getUniformLocation(sparkProg, "uRes"), canvas.width, canvas.height);
      gl.uniform1f(gl.getUniformLocation(sparkProg, "uDpr"), dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    const pointer = { x: 0, y: 0 };
    let seen = false;
    let raf = 0;
    let running = false;
    let last = 0;

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const k = Math.min(1, dt * 60);
      const hx = pts[0].x;
      const hy = pts[0].y;
      pts[0].x += (pointer.x - pts[0].x) * Math.min(1, smoothing * 1.6 * k);
      pts[0].y += (pointer.y - pts[0].y) * Math.min(1, smoothing * 1.6 * k);
      let spread = 0;
      for (let i = 1; i < n; i++) {
        pts[i].x += (pts[i - 1].x - pts[i].x) * Math.min(1, smoothing * k);
        pts[i].y += (pts[i - 1].y - pts[i].y) * Math.min(1, smoothing * k);
        spread = Math.max(spread, Math.abs(pts[i].x - pointer.x) + Math.abs(pts[i].y - pointer.y));
      }

      // Sparks fly off the head in proportion to its speed.
      const hv = Math.hypot(pts[0].x - hx, pts[0].y - hy);
      if (sparks && hv > 4) {
        const emit = Math.min(4, Math.floor(hv / 8) + 1);
        for (let e = 0; e < emit && sparkList.length < MAX_SPARKS; e++) {
          const a = Math.random() * Math.PI * 2;
          const s = 0.5 + Math.random() * 2.5;
          sparkList.push({ x: pts[0].x, y: pts[0].y, vx: Math.cos(a) * s + (pts[0].x - hx) * 0.15, vy: Math.sin(a) * s + (pts[0].y - hy) * 0.15, life: 1, seed: Math.random() });
        }
      }
      for (let i = sparkList.length - 1; i >= 0; i--) {
        const p = sparkList[i];
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.vx *= 0.94;
        p.vy = p.vy * 0.94 + 0.06 * k; // a little gravity
        p.life -= dt * 1.6;
        if (p.life <= 0) sparkList.splice(i, 1);
      }

      // Build the ribbon: two vertices per point, offset along the local normal.
      for (let i = 0; i < n; i++) {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(n - 1, i + 1)];
        let nx = -(b.y - a.y);
        let ny = b.x - a.x;
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;
        const t = 1 - i / (n - 1);
        const w = width * (0.15 + 0.85 * t) * 2 * dpr; // geometry includes the glow halo
        const x = pts[i].x * dpr;
        const y = pts[i].y * dpr;
        ribbonData.set([x + nx * w, y + ny * w, -1, t, x - nx * w, y - ny * w, 1, t], i * 8);
      }
      sparkList.forEach((p, i) => sparkData.set([p.x * dpr, p.y * dpr, p.life, p.seed], i * 4));

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (spread > 0.5) {
        gl.useProgram(ribbonProg);
        gl.bindVertexArray(ribbon.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, ribbon.buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, ribbonData);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, n * 2);
      }
      if (sparkList.length) {
        gl.useProgram(sparkProg);
        gl.bindVertexArray(spark.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, spark.buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparkData.subarray(0, sparkList.length * 4));
        gl.drawArrays(gl.POINTS, 0, sparkList.length);
      }
      gl.bindVertexArray(null);

      // Sleep once the ribbon has collapsed onto the pointer and the sparks are gone.
      if (spread > 0.5 || sparkList.length) raf = requestAnimationFrame(tick);
      else running = false;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!seen) {
        seen = true;
        for (const p of pts) {
          p.x = pointer.x;
          p.y = pointer.y;
        }
      }
      if (!running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(ribbon.buf);
      gl.deleteBuffer(spark.buf);
      gl.deleteVertexArray(ribbon.vao);
      gl.deleteVertexArray(spark.vao);
      gl.deleteProgram(ribbonProg);
      gl.deleteProgram(sparkProg);
    };
  }, [enabled, tailColor, headColor, width, length, smoothing, sparks]);

  if (!enabled) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex }}
    />
  );
}
