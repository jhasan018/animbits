"use client";

import { useEffect, useRef, useState } from "react";

type ClickSparkProps = {
  /** Spark color. */
  color?: string;
  /** Sparks per click. */
  count?: number;
  /** Spark thickness, in px. */
  size?: number;
  /** How far sparks fly (roughly, in px). */
  radius?: number;
  /** Milliseconds each burst lasts. */
  duration?: number;
  /** Streak length multiplier (0 = round embers). */
  lineWidth?: number;
  /** Downward pull on the sparks (0 = none). */
  gravity?: number;
  /** Draw an expanding shockwave ring. */
  ring?: boolean;
  zIndex?: number;
};

// Sparks: instanced streaks from (pos - vel * streak) to pos, glowing.
const SPARK_VERT = `#version 300 es
in vec2 aCorner;
in vec4 aSpark;   // x, y, vx, vy (device px, px per frame)
in vec2 aLife;    // life 1..0, seed
uniform vec2 uRes;
uniform float uSize;
uniform float uStreak;
out vec2 vLocal;
out vec2 vLife;
void main() {
  vec2 head = aSpark.xy;
  vec2 vel = aSpark.zw;
  vec2 tail = head - vel * (2.0 + 4.0 * uStreak);
  vec2 dir = head - tail;
  float len = max(length(dir), 0.001);
  vec2 t = dir / len;
  vec2 n = vec2(-t.y, t.x);
  float w = uSize * (0.5 + aLife.x);
  vec2 pos = mix(tail - t * w, head + t * w, aCorner.y) + n * aCorner.x * w * 2.0;
  vLocal = vec2(aCorner.x * 2.0, aCorner.y);
  vLife = aLife;
  vec2 c = pos / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const SPARK_FRAG = `#version 300 es
precision mediump float;
in vec2 vLocal;
in vec2 vLife;
uniform vec3 uColor;
out vec4 o;
void main() {
  float a = abs(vLocal.x);
  float core = exp(-a * a * 6.0);
  float glow = exp(-a * 2.2) * 0.4;
  float life = vLife.x;
  // Hot white when fresh, cooling to the spark color, then to a dim ember.
  vec3 c = mix(uColor * 0.6, mix(uColor, vec3(1.0), 0.6), life);
  vec3 col = c * (core + glow) * mix(0.3, 1.0, vLocal.y) * life;
  o = vec4(col, max(col.r, max(col.g, col.b)));
}`;

const RING_VERT = `#version 300 es
in vec2 aCorner;
in vec3 aRing;   // x, y, age 0..1
uniform vec2 uRes;
uniform float uRadius;
out vec2 vP;
out float vAge;
void main() {
  float r = uRadius * 1.6;
  vP = aCorner * 2.0;
  vAge = aRing.z;
  vec2 pos = aRing.xy + vec2(aCorner.x * 2.0, (aCorner.y * 2.0 - 1.0)) * r;
  vec2 c = pos / uRes * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const RING_FRAG = `#version 300 es
precision mediump float;
in vec2 vP;
in float vAge;
uniform vec3 uColor;
out vec4 o;
void main() {
  vec2 p = vec2(vP.x, vP.y - 1.0);
  float e = 1.0 - pow(1.0 - vAge, 3.0);
  float d = abs(length(p) - e);
  float a = exp(-d * d * 900.0) * (1.0 - vAge) * 0.8;
  o = vec4(uColor * a, a);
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
  gl.bindAttribLocation(p, 1, "aSpark");
  gl.bindAttribLocation(p, 2, "aLife");
  gl.bindAttribLocation(p, 3, "aRing");
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

const MAX_SPARKS = 600;
const MAX_RINGS = 12;

export default function ClickSpark({
  color = "#ffcf6b",
  count = 22,
  size = 1.6,
  radius = 70,
  duration = 700,
  lineWidth = 1,
  gravity = 1,
  ring = true,
  zIndex = 9999,
}: ClickSparkProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);

  // Decorative: render nothing at all for reduced-motion users.
  useEffect(() => {
    setEnabled(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!enabled || !canvas) return;
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    let sparkProg: WebGLProgram;
    let ringProg: WebGLProgram;
    try {
      sparkProg = createProgram(gl, SPARK_VERT, SPARK_FRAG);
      ringProg = createProgram(gl, RING_VERT, RING_FRAG);
    } catch (err) {
      console.warn("[ClickSpark]", err);
      return;
    }

    const corner = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, corner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0.5, 0, -0.5, 1, 0.5, 1]), gl.STATIC_DRAW);
    const sparkBuf = gl.createBuffer();
    const sparkData = new Float32Array(MAX_SPARKS * 6);
    gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf);
    gl.bufferData(gl.ARRAY_BUFFER, sparkData.byteLength, gl.DYNAMIC_DRAW);
    const sparkVao = gl.createVertexArray();
    gl.bindVertexArray(sparkVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, corner);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16);
    gl.vertexAttribDivisor(2, 1);
    const ringBuf = gl.createBuffer();
    const ringData = new Float32Array(MAX_RINGS * 3);
    gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
    gl.bufferData(gl.ARRAY_BUFFER, ringData.byteLength, gl.DYNAMIC_DRAW);
    const ringVao = gl.createVertexArray();
    gl.bindVertexArray(ringVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, corner);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(3, 1);
    gl.bindVertexArray(null);

    const rgb = hexToRgb(color);
    gl.useProgram(sparkProg);
    gl.uniform3fv(gl.getUniformLocation(sparkProg, "uColor"), rgb);
    gl.uniform1f(gl.getUniformLocation(sparkProg, "uStreak"), lineWidth);
    gl.useProgram(ringProg);
    gl.uniform3fv(gl.getUniformLocation(ringProg, "uColor"), rgb);

    let dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(sparkProg);
      gl.uniform2f(gl.getUniformLocation(sparkProg, "uRes"), canvas.width, canvas.height);
      gl.uniform1f(gl.getUniformLocation(sparkProg, "uSize"), size * dpr);
      gl.useProgram(ringProg);
      gl.uniform2f(gl.getUniformLocation(ringProg, "uRes"), canvas.width, canvas.height);
      gl.uniform1f(gl.getUniformLocation(ringProg, "uRadius"), radius * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    type Spark = { x: number; y: number; vx: number; vy: number; life: number; decay: number; seed: number };
    const sparks: Spark[] = [];
    const rings: { x: number; y: number; age: number }[] = [];
    let raf = 0;
    let running = false;
    let last = 0;

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const k = dt * 60;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * k;
        s.y += s.vy * k;
        s.vx *= Math.pow(0.9, k);
        s.vy = s.vy * Math.pow(0.9, k) + 0.12 * gravity * dpr * k;
        s.life -= s.decay * dt;
        if (s.life <= 0) sparks.splice(i, 1);
      }
      for (let i = rings.length - 1; i >= 0; i--) {
        rings[i].age += dt / (duration / 1000) * 1.3;
        if (rings[i].age >= 1) rings.splice(i, 1);
      }
      sparks.forEach((s, i) => sparkData.set([s.x, s.y, s.vx, s.vy, s.life, s.seed], i * 6));
      rings.forEach((r, i) => ringData.set([r.x, r.y, r.age], i * 3));

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      if (rings.length) {
        gl.useProgram(ringProg);
        gl.bindVertexArray(ringVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, ringData.subarray(0, rings.length * 3));
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rings.length);
      }
      if (sparks.length) {
        gl.useProgram(sparkProg);
        gl.bindVertexArray(sparkVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparkData.subarray(0, sparks.length * 6));
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sparks.length);
      }
      gl.bindVertexArray(null);
      // Only keep the loop alive while there is something to draw.
      if (sparks.length || rings.length) raf = requestAnimationFrame(tick);
      else running = false;
    };

    const onDown = (e: PointerEvent) => {
      const x = e.clientX * dpr;
      const y = e.clientY * dpr;
      const n = Math.max(1, Math.round(count));
      // Speed picked so the sparks coast roughly `radius` px with the drag above.
      const base = (radius * dpr) / 10;
      for (let i = 0; i < n && sparks.length < MAX_SPARKS; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
        const s = base * (0.5 + Math.random() * 0.9);
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - base * 0.25 * gravity, life: 1, decay: (1000 / duration) * (0.7 + Math.random() * 0.6), seed: Math.random() });
      }
      if (ring && rings.length < MAX_RINGS) rings.push({ x, y, age: 0 });
      if (!running) {
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    };
    window.addEventListener("pointerdown", onDown, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("resize", resize);
      [corner, sparkBuf, ringBuf].forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(sparkVao);
      gl.deleteVertexArray(ringVao);
      gl.deleteProgram(sparkProg);
      gl.deleteProgram(ringProg);
    };
  }, [enabled, color, count, size, radius, duration, lineWidth, gravity, ring]);

  if (!enabled) return null;
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex }}
    />
  );
}
