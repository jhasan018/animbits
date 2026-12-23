"use client";

import { useEffect, useRef } from "react";

type MetaballsProps = {
  className?: string;
  /** Liquid color: one color, or two for a bottom-to-top gradient. */
  color?: string | [string, string];
  /** Number of drifting blobs (1–16). */
  count?: number;
  /** Average blob radius, in px. */
  size?: number;
  /** Drift speed (1 = default). */
  speed?: number;
  /** Add a blob that follows the cursor. */
  followMouse?: boolean;
};

const MAX = 16;

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform vec3 uBalls[17]; // x, y, radius in pixels; the last one is the cursor blob
uniform int uCount;
uniform vec3 uC0;
uniform vec3 uC1;
out vec4 o;

void main() {
  vec2 p = gl_FragCoord.xy;
  float field = 0.0;
  for (int i = 0; i < 17; i++) {
    if (i >= uCount) break;
    vec2 d = p - uBalls[i].xy;
    float r = uBalls[i].z;
    field += (r * r) / (dot(d, d) + 1.0);
  }
  field += (uBalls[16].z * uBalls[16].z) / (dot(p - uBalls[16].xy, p - uBalls[16].xy) + 1.0);
  // Antialiased edge where the summed field crosses 1.
  float w = max(fwidth(field), 1e-4);
  float a = clamp((field - 1.0) / w + 0.5, 0.0, 1.0);
  vec3 col = mix(uC0, uC1, gl_FragCoord.y / uRes.y);
  col += 0.12 * smoothstep(1.0, 4.0, field); // brighter cores
  o = vec4(col * a, a);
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

export default function Metaballs({
  className = "",
  color = ["#ff3d77", "#7c5cff"],
  count = 8,
  size = 56,
  speed = 1,
  followMouse = true,
}: MetaballsProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [cA, cB] = Array.isArray(color) ? color : [color, color];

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
      console.warn("[Metaballs]", err);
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
    const uBalls = u("uBalls[0]");
    const n = Math.max(1, Math.min(MAX, Math.round(count)));
    gl.uniform1i(u("uCount"), n);
    gl.uniform3fv(u("uC0"), hexToRgb(cA));
    gl.uniform3fv(u("uC1"), hexToRgb(cB));
    gl.clearColor(0, 0, 0, 0);

    let dpr = 1;
    let W = 1;
    let H = 1;
    // Positions are in CSS px (y down) and converted to canvas pixels when uploaded.
    const balls = Array.from({ length: n }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: size * (0.6 + Math.random() * 0.8),
      a: Math.random() * Math.PI * 2,
      s: (0.4 + Math.random() * 0.6) * (i % 2 ? 1 : -1),
    }));
    const mouse = { x: 0, y: 0, r: 0, target: 0 };
    const data = new Float32Array(17 * 3);

    const upload = () => {
      for (let i = 0; i < n; i++) {
        const b = balls[i];
        data[i * 3] = b.x * W * dpr;
        data[i * 3 + 1] = (1 - b.y) * H * dpr;
        data[i * 3 + 2] = b.r * dpr;
      }
      data[48] = mouse.x * dpr;
      data[49] = (H - mouse.y) * dpr;
      data[50] = mouse.r * dpr;
      gl.uniform3fv(uBalls, data);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const step = (dt: number) => {
      for (const b of balls) {
        // Smoothly turning drift, bouncing softly off the edges.
        b.a += b.s * 0.4 * dt * speed;
        b.x += Math.cos(b.a) * 0.06 * dt * speed;
        b.y += Math.sin(b.a * 0.8) * 0.06 * dt * speed;
        if (b.x < 0.05 || b.x > 0.95) b.a = Math.PI - b.a;
        if (b.y < 0.05 || b.y > 0.95) b.a = -b.a;
        b.x = Math.min(0.95, Math.max(0.05, b.x));
        b.y = Math.min(0.95, Math.max(0.05, b.y));
      }
      mouse.r += (mouse.target - mouse.r) * Math.min(1, dt * 6);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, mount.clientWidth);
      H = Math.max(1, mount.clientHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      upload();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
      if (mouse.target === 0 && inside) {
        mouse.x = x;
        mouse.y = y;
      }
      mouse.x += (x - mouse.x) * 0.35;
      mouse.y += (y - mouse.y) * 0.35;
      mouse.target = inside ? size * 0.9 : 0;
    };
    if (followMouse && !reduced) window.addEventListener("pointermove", onMove, { passive: true });

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      step(dt);
      upload();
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
      gl.deleteBuffer(buffer);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [cA, cB, count, size, speed, followMouse]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
