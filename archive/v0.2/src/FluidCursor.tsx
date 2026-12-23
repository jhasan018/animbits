"use client";

import { useEffect, useRef } from "react";

type FluidCursorProps = {
  /** Strength of the push the cursor gives the fluid. */
  splatForce?: number;
  /** Size of each ink splat. */
  splatRadius?: number;
  /** How fast the ink fades (higher = fades sooner). */
  densityDissipation?: number;
  /** How fast motion calms down (higher = calmer). */
  velocityDissipation?: number;
  /** Swirliness. 0 = smooth, 30 = default, 50+ = very curly. */
  curl?: number;
  /** Fixed ink color as [r, g, b] (0–1). Leave empty for shifting rainbow colors. */
  color?: [number, number, number];
  /** Ink brightness when using rainbow colors. */
  intensity?: number;
  zIndex?: number;
};

const SIM_RES = 128;
const DYE_RES = 1024;
const PRESSURE_ITERATIONS = 20;
const PRESSURE_DECAY = 0.8;

const VERT = `#version 300 es
precision highp float;
in vec2 aPos;
uniform vec2 texel;
out vec2 vUv; out vec2 vL; out vec2 vR; out vec2 vT; out vec2 vB;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vL = vUv - vec2(texel.x, 0.0); vR = vUv + vec2(texel.x, 0.0);
  vT = vUv + vec2(0.0, texel.y); vB = vUv - vec2(0.0, texel.y);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB;
out vec4 o;
`;

const FRAG = {
  splat: `${HEAD}
uniform sampler2D uTarget; uniform float aspect; uniform vec3 color; uniform vec2 point; uniform float radius;
void main() {
  vec2 p = vUv - point; p.x *= aspect;
  vec3 s = exp(-dot(p, p) / radius) * color;
  o = vec4(texture(uTarget, vUv).xyz + s, 1.0);
}`,
  advect: `${HEAD}
uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 velTexel; uniform float dt; uniform float dissipation;
void main() {
  vec2 coord = vUv - dt * texture(uVelocity, vUv).xy * velTexel;
  o = texture(uSource, coord) / (1.0 + dissipation * dt); o.a = 1.0;
}`,
  divergence: `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).x; float R = texture(uVelocity, vR).x;
  float T = texture(uVelocity, vT).y; float B = texture(uVelocity, vB).y;
  vec2 C = texture(uVelocity, vUv).xy;
  if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x;
  if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`,
  curl: `${HEAD}
uniform sampler2D uVelocity;
void main() {
  float L = texture(uVelocity, vL).y; float R = texture(uVelocity, vR).y;
  float T = texture(uVelocity, vT).x; float B = texture(uVelocity, vB).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`,
  vorticity: `${HEAD}
uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt;
void main() {
  float L = texture(uCurl, vL).x; float R = texture(uCurl, vR).x;
  float T = texture(uCurl, vT).x; float B = texture(uCurl, vB).x;
  float C = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= curl * C; force.y *= -1.0;
  vec2 vel = texture(uVelocity, vUv).xy + force * dt;
  o = vec4(clamp(vel, -1000.0, 1000.0), 0.0, 1.0);
}`,
  pressure: `${HEAD}
uniform sampler2D uPressure; uniform sampler2D uDivergence;
void main() {
  float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x;
  float div = texture(uDivergence, vUv).x;
  o = vec4((L + R + B + T - div) * 0.25, 0.0, 0.0, 1.0);
}`,
  gradient: `${HEAD}
uniform sampler2D uPressure; uniform sampler2D uVelocity;
void main() {
  float L = texture(uPressure, vL).x; float R = texture(uPressure, vR).x;
  float T = texture(uPressure, vT).x; float B = texture(uPressure, vB).x;
  vec2 vel = texture(uVelocity, vUv).xy - vec2(R - L, T - B);
  o = vec4(vel, 0.0, 1.0);
}`,
  scale: `${HEAD}
uniform sampler2D uTexture; uniform float value;
void main() { o = value * texture(uTexture, vUv); }`,
  display: `${HEAD}
uniform sampler2D uTexture;
void main() {
  vec3 c = texture(uTexture, vUv).rgb;
  float a = clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0);
  o = vec4(min(c, vec3(a)), a);
}`,
};

type Uniforms = Record<string, WebGLUniformLocation | null>;
type Prog = { program: WebGLProgram; u: Uniforms };
type FBO = {
  tex: WebGLTexture; fbo: WebGLFramebuffer; w: number; h: number; texel: [number, number];
  attach: (unit: number) => number;
};
type DoubleFBO = { read: FBO; write: FBO; swap: () => void };

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6), f = h * 6 - i;
  const p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  return ([[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]] as const)[i % 6] as [number, number, number];
}

export default function FluidCursor({
  splatForce = 6000,
  splatRadius = 0.25,
  densityDissipation = 1.5,
  velocityDissipation = 0.4,
  curl = 30,
  color,
  intensity = 0.15,
  zIndex = 50,
}: FluidCursorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const colorKey = color ? color.join(",") : "";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return; // No WebGL2: show nothing rather than break the page.
    if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) return;

    // --- helpers ---------------------------------------------------------
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader error");
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const shaders: WebGLShader[] = [vs];
    const programs: WebGLProgram[] = [];
    const makeProg = (fragSrc: string): Prog => {
      const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
      shaders.push(fs);
      const program = gl.createProgram()!;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.bindAttribLocation(program, 0, "aPos");
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "link error");
      programs.push(program);
      const u: Uniforms = {};
      const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(program, i)!.name;
        u[name] = gl.getUniformLocation(program, name);
      }
      return { program, u };
    };

    let P: Record<keyof typeof FRAG, Prog>;
    try {
      P = Object.fromEntries(Object.entries(FRAG).map(([k, src]) => [k, makeProg(src)])) as Record<keyof typeof FRAG, Prog>;
    } catch (err) {
      console.warn("FluidCursor disabled:", err);
      return;
    }

    // Full-screen quad
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(0);

    const textures: WebGLTexture[] = [];
    const framebuffers: WebGLFramebuffer[] = [];
    const createFBO = (w: number, h: number): FBO => {
      gl.activeTexture(gl.TEXTURE0);
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      const fbo = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      textures.push(tex);
      framebuffers.push(fbo);
      return {
        tex, fbo, w, h, texel: [1 / w, 1 / h],
        attach(unit) {
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          return unit;
        },
      };
    };
    const createDouble = (w: number, h: number): DoubleFBO => {
      const d = {
        read: createFBO(w, h),
        write: createFBO(w, h),
        swap() { const t = d.read; d.read = d.write; d.write = t; },
      };
      return d;
    };
    const blit = (target: FBO | null) => {
      if (target) {
        gl.viewport(0, 0, target.w, target.h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      } else {
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const use = (p: Prog, texel: [number, number]) => {
      gl.useProgram(p.program);
      gl.uniform2f(p.u.texel, texel[0], texel[1]);
      return p.u;
    };
    const getRes = (res: number) => {
      let aspect = gl.drawingBufferWidth / gl.drawingBufferHeight;
      if (aspect < 1) aspect = 1 / aspect;
      const min = Math.round(res), max = Math.round(res * aspect);
      return gl.drawingBufferWidth > gl.drawingBufferHeight ? { w: max, h: min } : { w: min, h: max };
    };

    // --- simulation targets ---------------------------------------------
    let dye: DoubleFBO, velocity: DoubleFBO, pressure: DoubleFBO, divergence: FBO, curlFbo: FBO;
    const freeTargets = () => {
      textures.splice(0).forEach((t) => gl.deleteTexture(t));
      framebuffers.splice(0).forEach((f) => gl.deleteFramebuffer(f));
    };
    const initTargets = () => {
      freeTargets();
      const sim = getRes(SIM_RES), dyeRes = getRes(DYE_RES);
      dye = createDouble(dyeRes.w, dyeRes.h);
      velocity = createDouble(sim.w, sim.h);
      pressure = createDouble(sim.w, sim.h);
      divergence = createFBO(sim.w, sim.h);
      curlFbo = createFBO(sim.w, sim.h);
    };

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        initTargets();
      }
    };
    canvas.width = 0; // force init on first resize
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // --- input -------------------------------------------------------------
    const fixed = colorKey ? (colorKey.split(",").map(Number) as [number, number, number]) : null;
    const pointer = { x: 0, y: 0, dx: 0, dy: 0, moved: false, started: false };
    let hue = Math.random();
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = 1 - (e.clientY - rect.top) / rect.height;
      if (!pointer.started) {
        pointer.x = x;
        pointer.y = y;
        pointer.started = true;
        return;
      }
      const aspect = rect.width / rect.height;
      let dx = x - pointer.x, dy = y - pointer.y;
      if (aspect < 1) dx *= aspect;
      if (aspect > 1) dy /= aspect;
      pointer.dx += dx;
      pointer.dy += dy;
      pointer.x = x;
      pointer.y = y;
      pointer.moved = Math.abs(pointer.dx) + Math.abs(pointer.dy) > 0;
    };
    window.addEventListener("pointermove", onMove);

    const splat = (x: number, y: number, dx: number, dy: number, c: [number, number, number]) => {
      const aspect = canvas.width / canvas.height;
      const radius = (splatRadius / 100) * (aspect > 1 ? aspect : 1);
      let u = use(P.splat, velocity.read.texel);
      gl.uniform1i(u.uTarget, velocity.read.attach(0));
      gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.point, x, y);
      gl.uniform3f(u.color, dx, dy, 0);
      gl.uniform1f(u.radius, radius);
      blit(velocity.write);
      velocity.swap();

      u = use(P.splat, dye.read.texel);
      gl.uniform1i(u.uTarget, dye.read.attach(0));
      gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.point, x, y);
      gl.uniform3f(u.color, c[0], c[1], c[2]);
      gl.uniform1f(u.radius, radius);
      blit(dye.write);
      dye.swap();
    };

    // --- main loop -------------------------------------------------------
    const step = (dt: number) => {
      gl.disable(gl.BLEND);
      const vt = velocity.read.texel;

      let u = use(P.curl, vt);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      blit(curlFbo);

      u = use(P.vorticity, vt);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      gl.uniform1i(u.uCurl, curlFbo.attach(1));
      gl.uniform1f(u.curl, curl);
      gl.uniform1f(u.dt, dt);
      blit(velocity.write);
      velocity.swap();

      u = use(P.divergence, vt);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      blit(divergence);

      u = use(P.scale, vt);
      gl.uniform1i(u.uTexture, pressure.read.attach(0));
      gl.uniform1f(u.value, PRESSURE_DECAY);
      blit(pressure.write);
      pressure.swap();

      u = use(P.pressure, vt);
      gl.uniform1i(u.uDivergence, divergence.attach(0));
      for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
        gl.uniform1i(u.uPressure, pressure.read.attach(1));
        blit(pressure.write);
        pressure.swap();
      }

      u = use(P.gradient, vt);
      gl.uniform1i(u.uPressure, pressure.read.attach(0));
      gl.uniform1i(u.uVelocity, velocity.read.attach(1));
      blit(velocity.write);
      velocity.swap();

      u = use(P.advect, vt);
      gl.uniform2f(u.velTexel, vt[0], vt[1]);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      gl.uniform1i(u.uSource, velocity.read.attach(0));
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.dissipation, velocityDissipation);
      blit(velocity.write);
      velocity.swap();

      u = use(P.advect, dye.read.texel);
      gl.uniform2f(u.velTexel, vt[0], vt[1]);
      gl.uniform1i(u.uVelocity, velocity.read.attach(0));
      gl.uniform1i(u.uSource, dye.read.attach(1));
      gl.uniform1f(u.dt, dt);
      gl.uniform1f(u.dissipation, densityDissipation);
      blit(dye.write);
      dye.swap();
    };

    const render = () => {
      const u = use(P.display, dye.read.texel);
      gl.uniform1i(u.uTexture, dye.read.attach(0));
      blit(null);
    };

    let raf = 0;
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 1 / 60);
      last = now;
      resizeCanvas();
      if (pointer.moved) {
        hue = (hue + dt * 0.1) % 1;
        const c = fixed ?? (hsvToRgb(hue, 1, 1).map((v) => v * intensity) as [number, number, number]);
        splat(pointer.x, pointer.y, pointer.dx * splatForce, pointer.dy * splatForce, c);
        pointer.dx = 0;
        pointer.dy = 0;
        pointer.moved = false;
      }
      step(dt);
      render();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("pointermove", onMove);
      freeTargets();
      programs.forEach((p) => gl.deleteProgram(p));
      shaders.forEach((s) => gl.deleteShader(s));
      gl.deleteBuffer(vbo);
    };
  }, [splatForce, splatRadius, densityDissipation, velocityDissipation, curl, colorKey, intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex }}
    />
  );
}
