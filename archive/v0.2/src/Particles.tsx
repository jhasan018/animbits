"use client";

import { useEffect, useRef } from "react";

type ParticlesProps = {
  className?: string;
  /** Number of particles, all simulated on the GPU. 20k–60k looks rich. */
  count?: number;
  /** Particle color, or two colors: slow particles use the first, fast ones the second. */
  color?: string | [string, string];
  /** Particle size, in px. */
  size?: number;
  /** Flow speed (1 = default). */
  speed?: number;
  /** How the cursor stirs the flow. */
  mouseMode?: "vortex" | "repel" | "attract" | "none";
  /** Reach of the cursor, in px. */
  mouseRadius?: number;
  /** 0–0.98, how long the glowing trails linger (0 = no trails). */
  trail?: number;
  /** Size of the swirls in the flow (higher = smaller, busier swirls). */
  turbulence?: number;
};

// Simulation: each particle's position/velocity is updated on the GPU and written back with
// transform feedback, so 50k particles cost almost no CPU.
const SIM_VERT = `#version 300 es
in vec2 aPos;    // 0..1
in vec2 aVel;
in float aSeed;
uniform float uTime;
uniform float uDt;
uniform float uSpeed;
uniform float uAspect;
uniform float uTurb;
uniform vec3 uMouse;     // x, y (0..1, y down), active
uniform float uRadius;   // in units of height
uniform int uMode;       // 0 vortex, 1 repel, 2 attract, 3 none
out vec2 vPos;
out vec2 vVel;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float potential(vec2 p) {
  return noise(p) + 0.5 * noise(p * 2.03 + 7.1) + 0.25 * noise(p * 4.01 + 3.3);
}
// Curl of a noise potential: a swirling flow that never bunches up or drains away.
vec2 curl(vec2 p) {
  float e = 0.01;
  float dx = potential(p + vec2(e, 0.0)) - potential(p - vec2(e, 0.0));
  float dy = potential(p + vec2(0.0, e)) - potential(p - vec2(0.0, e));
  return vec2(dy, -dx) / (2.0 * e);
}
void main() {
  vec2 p = aPos;
  vec2 q = vec2(p.x * uAspect, p.y) * uTurb + vec2(uTime * 0.03, -uTime * 0.02);
  vec2 flow = curl(q) * 0.018 * uSpeed;
  vec2 v = mix(aVel, flow, 0.06);

  if (uMouse.z > 0.5 && uMode < 3) {
    vec2 d = vec2((p.x - uMouse.x) * uAspect, p.y - uMouse.y);
    float dist = length(d);
    float f = smoothstep(uRadius, 0.0, dist);
    vec2 dir = d / max(dist, 1e-4);
    vec2 force = uMode == 0 ? vec2(-dir.y, dir.x) * 1.6 + dir * 0.4 : (uMode == 1 ? dir : -dir);
    force.x /= uAspect;
    v += force * f * 0.004 * (0.6 + aSeed);
  }
  p += v * uDt * 60.0 * 0.05;
  p = fract(p + 1.0); // wrap around the edges
  vPos = p;
  vVel = v;
}`;

const SIM_FRAG = `#version 300 es
precision mediump float;
out vec4 o;
void main() { o = vec4(0.0); }`;

const DRAW_VERT = `#version 300 es
in vec2 aPos;
in vec2 aVel;
in float aSeed;
uniform float uSize;
uniform float uDpr;
uniform vec3 uC0;
uniform vec3 uC1;
out vec3 vColor;
void main() {
  gl_Position = vec4(aPos.x * 2.0 - 1.0, 1.0 - aPos.y * 2.0, 0.0, 1.0);
  float sp = clamp(length(aVel) * 22.0, 0.0, 1.0);
  gl_PointSize = uSize * uDpr * (0.6 + 0.8 * aSeed);
  vColor = mix(uC0, uC1, sp) * (0.55 + 0.45 * sp) * (0.7 + 0.3 * aSeed);
}`;

const DRAW_FRAG = `#version 300 es
precision mediump float;
in vec3 vColor;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.05, d) * 0.45;
  o = vec4(vColor * a, a);
}`;

const QUAD_VERT = `#version 300 es
in vec2 aQuad;
out vec2 vUv;
void main() { vUv = aQuad * 0.5 + 0.5; gl_Position = vec4(aQuad, 0.0, 1.0); }`;

// Trails: last frame, dimmed a little (with a floor so 8-bit values always reach zero).
const FADE_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uPrev;
uniform float uFade;
out vec4 o;
void main() { o = max(texture(uPrev, vUv) * uFade - 2.0 / 255.0, 0.0); }`;

const COPY_FRAG = `#version 300 es
precision mediump float;
in vec2 vUv;
uniform sampler2D uTex;
out vec4 o;
void main() { o = texture(uTex, vUv); }`;

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function createProgram(gl: WebGL2RenderingContext, vs: string, fs: string, feedback?: string[]) {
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
  gl.bindAttribLocation(p, 1, "aVel");
  gl.bindAttribLocation(p, 2, "aSeed");
  gl.bindAttribLocation(p, 3, "aQuad");
  if (feedback) gl.transformFeedbackVaryings(p, feedback, gl.INTERLEAVED_ATTRIBS);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

export default function Particles({
  className = "",
  count = 30000,
  color = ["#5b6cff", "#7df9ff"],
  size = 1.6,
  speed = 1,
  mouseMode = "vortex",
  mouseRadius = 160,
  trail = 0.85,
  turbulence = 2.2,
}: ParticlesProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [c0, c1] = Array.isArray(color) ? color : [color, color];

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    let sim: WebGLProgram, draw: WebGLProgram, fade: WebGLProgram, copy: WebGLProgram;
    try {
      sim = createProgram(gl, SIM_VERT, SIM_FRAG, ["vPos", "vVel"]);
      draw = createProgram(gl, DRAW_VERT, DRAW_FRAG);
      fade = createProgram(gl, QUAD_VERT, FADE_FRAG);
      copy = createProgram(gl, QUAD_VERT, COPY_FRAG);
    } catch (err) {
      console.warn("[Particles]", err);
      return;
    }
    mount.appendChild(canvas);

    const n = Math.max(1000, Math.round(count));
    // Two state buffers (pos.xy, vel.xy) we ping-pong between, plus a static seed buffer.
    const init = new Float32Array(n * 4);
    const seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      init[i * 4] = Math.random();
      init[i * 4 + 1] = Math.random();
      seeds[i] = Math.random();
    }
    const stateBufs = [gl.createBuffer()!, gl.createBuffer()!];
    for (const b of stateBufs) {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, init, gl.DYNAMIC_COPY);
    }
    const seedBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    const vaos = stateBufs.map((b) => {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
      gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0);
      return vao;
    });
    const tf = gl.createTransformFeedback();
    let cur = 0;

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const quadVao = gl.createVertexArray();
    gl.bindVertexArray(quadVao);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // Trail buffers: two textures, the new frame is drawn on top of the faded old one.
    const targets = [0, 1].map(() => {
      const tex = gl.createTexture()!;
      const fbo = gl.createFramebuffer()!;
      return { tex, fbo };
    });
    let read = 0;
    let W = 1;
    let H = 1;
    let dpr = 1;
    const allocTargets = () => {
      for (const t of targets) {
        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    const su = (n2: string) => gl.getUniformLocation(sim, n2);
    const du = (n2: string) => gl.getUniformLocation(draw, n2);
    gl.useProgram(draw);
    gl.uniform3fv(du("uC0"), hexToRgb(c0));
    gl.uniform3fv(du("uC1"), hexToRgb(c1));
    gl.uniform1f(du("uSize"), size);
    gl.useProgram(sim);
    gl.uniform1f(su("uSpeed"), speed);
    gl.uniform1f(su("uTurb"), turbulence);
    gl.uniform1i(su("uMode"), { vortex: 0, repel: 1, attract: 2, none: 3 }[mouseMode]);
    gl.useProgram(fade);
    gl.uniform1i(gl.getUniformLocation(fade, "uPrev"), 0);
    gl.uniform1f(gl.getUniformLocation(fade, "uFade"), Math.max(0, Math.min(0.98, trail)));
    gl.useProgram(copy);
    gl.uniform1i(gl.getUniformLocation(copy, "uTex"), 0);

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, mount.clientWidth);
      H = Math.max(1, mount.clientHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      allocTargets();
      gl.useProgram(sim);
      gl.uniform1f(su("uAspect"), W / H);
      gl.uniform1f(su("uRadius"), mouseRadius / H);
      gl.useProgram(draw);
      gl.uniform1f(du("uDpr"), dpr);
    };

    const mouse = { x: 0, y: 0, on: 0 };
    let elapsed = 0;
    const frame = (dt: number) => {
      // 1) simulate
      gl.useProgram(sim);
      gl.uniform1f(su("uTime"), elapsed);
      gl.uniform1f(su("uDt"), dt);
      gl.uniform3f(su("uMouse"), mouse.x, mouse.y, mouse.on);
      gl.bindVertexArray(vaos[cur]);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, stateBufs[1 - cur]);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, n);
      gl.endTransformFeedback();
      gl.disable(gl.RASTERIZER_DISCARD);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
      cur = 1 - cur;

      // 2) fade the previous frame into the other target, then add the particles on top
      const write = 1 - read;
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[write].fbo);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.useProgram(fade);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex);
      gl.bindVertexArray(quadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(draw);
      gl.bindVertexArray(vaos[cur]);
      gl.drawArrays(gl.POINTS, 0, n);
      read = write;

      // 3) show it
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.BLEND);
      gl.useProgram(copy);
      gl.bindTexture(gl.TEXTURE_2D, targets[read].tex);
      gl.bindVertexArray(quadVao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ro = new ResizeObserver(() => {
      resize();
      // Reduced motion: let the flow settle into its pattern once, then hold still.
      for (let i = 0; i < (reduced ? 40 : 1); i++) frame(1 / 60);
    });
    ro.observe(mount);
    resize();

    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width;
      mouse.y = (e.clientY - r.top) / r.height;
      mouse.on = mouse.x >= 0 && mouse.x <= 1 && mouse.y >= 0 && mouse.y <= 1 ? 1 : 0;
    };
    const onLeave = () => (mouse.on = 0);
    if (!reduced && mouseMode !== "none") {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      elapsed += dt;
      frame(dt);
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
      document.documentElement.removeEventListener("pointerleave", onLeave);
      stateBufs.forEach((b) => gl.deleteBuffer(b));
      gl.deleteBuffer(seedBuf);
      gl.deleteBuffer(quadBuf);
      vaos.forEach((v) => gl.deleteVertexArray(v));
      gl.deleteVertexArray(quadVao);
      gl.deleteTransformFeedback(tf);
      targets.forEach((t) => {
        gl.deleteTexture(t.tex);
        gl.deleteFramebuffer(t.fbo);
      });
      [sim, draw, fade, copy].forEach((p) => gl.deleteProgram(p));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [count, c0, c1, size, speed, mouseMode, mouseRadius, trail, turbulence]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
