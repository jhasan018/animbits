"use client";

import { useEffect, useRef } from "react";

type ParticleMorphProps = {
  /** Words (or short phrases) the particles form, one after another. */
  words: string[];
  className?: string;
  /** Height of the effect. The width fills the parent. */
  height?: number | string;
  /** Two colors blended across the particles, left to right. */
  colors?: [string, string];
  /** Number of particles. 6000–15000 looks rich; lower it for weak devices. */
  particleCount?: number;
  /** Particle size, in px. */
  particleSize?: number;
  /** Milliseconds each word holds before morphing to the next. */
  interval?: number;
  /** Font weight used to shape the words. */
  fontWeight?: number | string;
  /** Font family used to shape the words. Defaults to the inherited font. */
  fontFamily?: string;
  /** Reach of the cursor, in px. 0 = no interaction. */
  mouseRadius?: number;
  /** How hard the cursor scatters particles. */
  mouseForce?: number;
  /** How much particles spiral while travelling to a new word. */
  swirl?: number;
};

const VERT = `#version 300 es
in vec3 aData;  // x, y (css px), speed
in float aSeed;
uniform vec2 uRes;
uniform float uSize;
uniform float uDpr;
uniform vec3 uC0;
uniform vec3 uC1;
out vec3 vColor;
out float vAlpha;
void main() {
  vec2 clip = (aData.xy / uRes) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  float speed = clamp(aData.z * 0.06, 0.0, 1.0);
  gl_PointSize = uSize * uDpr * (0.6 + 0.8 * aSeed) * (1.0 + speed * 0.6);
  vec3 base = mix(uC0, uC1, clamp(aData.x / uRes.x + (aSeed - 0.5) * 0.25, 0.0, 1.0));
  // Fast particles flare toward white: motion reads as energy.
  vColor = mix(base, vec3(1.0), speed * 0.7);
  vAlpha = 0.7 + 0.3 * aSeed;
}`;

const FRAG = `#version 300 es
precision mediump float;
in vec3 vColor;
in float vAlpha;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5);
  // Soft halo plus a bright core.
  float a = smoothstep(0.5, 0.0, d) * 0.6 + smoothstep(0.22, 0.0, d) * 0.6;
  o = vec4(vColor * a * vAlpha, a * vAlpha); // premultiplied, drawn additively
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

/** Rasterize a word and return the filled pixel positions (css px), shuffled. */
function sampleWord(word: string, W: number, H: number, font: (size: number) => string, count: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.floor(W));
  c.height = Math.max(1, Math.floor(H));
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  let size = H * 0.72;
  ctx.font = font(size);
  const w = ctx.measureText(word).width;
  if (w > W * 0.92) size *= (W * 0.92) / w;
  ctx.font = font(size);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.fillText(word, W / 2, H / 2);
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  // Pick a sampling step that yields roughly `count` points.
  let filled = 0;
  for (let i = 3; i < data.length; i += 16) if (data[i] > 128) filled++;
  const step = Math.max(1, Math.sqrt((filled * 4) / Math.max(1, count)));
  const pts: number[] = [];
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      const jx = x + Math.random() * step;
      const jy = y + Math.random() * step;
      const ix = Math.min(c.width - 1, jx | 0);
      const iy = Math.min(c.height - 1, jy | 0);
      if (data[(iy * c.width + ix) * 4 + 3] > 128) pts.push(jx, jy);
    }
  }
  // Shuffle pairs so each morph sends particles to random new spots (more swirl).
  for (let i = pts.length / 2 - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pts[i * 2], pts[j * 2]] = [pts[j * 2], pts[i * 2]];
    [pts[i * 2 + 1], pts[j * 2 + 1]] = [pts[j * 2 + 1], pts[i * 2 + 1]];
  }
  return pts;
}

export default function ParticleMorph({
  words,
  className = "",
  height = 320,
  colors = ["#22d3ee", "#a78bfa"],
  particleCount = 12000,
  particleSize = 2.8,
  interval = 3200,
  fontWeight = 800,
  fontFamily,
  mouseRadius = 110,
  mouseForce = 1,
  swirl = 1,
}: ParticleMorphProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const wordKey = words.join("\u0000");
  const [c0, c1] = colors;

  useEffect(() => {
    const mount = mountRef.current;
    const list = wordKey.split("\u0000").filter(Boolean);
    if (!mount || list.length === 0) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    mount.appendChild(canvas);

    let program: WebGLProgram;
    try {
      program = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[ParticleMorph]", err);
      canvas.remove();
      return;
    }

    const n = Math.max(100, Math.round(particleCount));
    // Per particle: position, velocity, target.
    const pos = new Float32Array(n * 2);
    const vel = new Float32Array(n * 2);
    const tgt = new Float32Array(n * 2);
    const draw = new Float32Array(n * 3); // x, y, speed for the GPU
    const seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) seeds[i] = Math.random();

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const dataBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dataBuf);
    gl.bufferData(gl.ARRAY_BUFFER, draw.byteLength, gl.DYNAMIC_DRAW);
    const aData = gl.getAttribLocation(program, "aData");
    gl.enableVertexAttribArray(aData);
    gl.vertexAttribPointer(aData, 3, gl.FLOAT, false, 0, 0);
    const seedBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, seedBuf);
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    const aSeed = gl.getAttribLocation(program, "aSeed");
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 1, gl.FLOAT, false, 0, 0);

    gl.useProgram(program);
    const uRes = gl.getUniformLocation(program, "uRes");
    const uDpr = gl.getUniformLocation(program, "uDpr");
    gl.uniform1f(gl.getUniformLocation(program, "uSize"), particleSize);
    gl.uniform3fv(gl.getUniformLocation(program, "uC0"), hexToRgb(c0));
    gl.uniform3fv(gl.getUniformLocation(program, "uC1"), hexToRgb(c1));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // additive: overlapping particles glow
    gl.clearColor(0, 0, 0, 0);

    const family = fontFamily ?? getComputedStyle(mount).fontFamily ?? "sans-serif";
    const font = (size: number) => `${fontWeight} ${size}px ${family}`;
    let W = 1;
    let H = 1;
    let dpr = 1;
    let word = 0;

    const setTargets = () => {
      const pts = sampleWord(list[word], W, H, font, n);
      const m = pts.length / 2;
      for (let i = 0; i < n; i++) {
        if (m === 0) {
          tgt[i * 2] = W / 2;
          tgt[i * 2 + 1] = H / 2;
          continue;
        }
        // More particles than points: extras double up on random points (denser glow).
        const k = i < m ? i : Math.floor(Math.random() * m);
        tgt[i * 2] = pts[k * 2];
        tgt[i * 2 + 1] = pts[k * 2 + 1];
      }
    };

    const render = () => {
      for (let i = 0; i < n; i++) {
        draw[i * 3] = pos[i * 2];
        draw[i * 3 + 1] = pos[i * 2 + 1];
        draw[i * 3 + 2] = Math.hypot(vel[i * 2], vel[i * 2 + 1]);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, dataBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, draw);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, n);
    };

    const mouse = { x: -1e5, y: -1e5, active: false };
    const step = (dt: number) => {
      const k = Math.min(3, dt * 60);
      const spring = 0.02 * k;
      const damp = Math.pow(0.84, k);
      const R = mouseRadius;
      const R2 = R * R;
      for (let i = 0; i < n; i++) {
        const ix = i * 2;
        const iy = ix + 1;
        const dx = tgt[ix] - pos[ix];
        const dy = tgt[iy] - pos[iy];
        let fx = dx * spring;
        let fy = dy * spring;
        // Sideways pull proportional to distance: particles spiral in instead of flying straight.
        const s = (seeds[i] - 0.5) * 0.006 * swirl * k;
        fx += -dy * s;
        fy += dx * s;
        if (mouse.active && R > 0) {
          const mx = pos[ix] - mouse.x;
          const my = pos[iy] - mouse.y;
          const d2 = mx * mx + my * my;
          if (d2 < R2 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = (1 - d / R) ** 2 * 6 * mouseForce * k;
            fx += (mx / d) * f;
            fy += (my / d) * f;
          }
        }
        vel[ix] = (vel[ix] + fx) * damp;
        vel[iy] = (vel[iy] + fy) * damp;
        pos[ix] += vel[ix] * k;
        pos[iy] += vel[iy] * k;
      }
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let first = true;
    const layout = () => {
      const oldW = W;
      const oldH = H;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(1, mount.clientWidth);
      H = Math.max(1, mount.clientHeight);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, W, H);
      gl.uniform1f(uDpr, dpr);
      setTargets();
      if (first || reduced) {
        // Start scattered across the area, so the first word assembles itself.
        for (let i = 0; i < n; i++) {
          pos[i * 2] = reduced ? tgt[i * 2] : Math.random() * W;
          pos[i * 2 + 1] = reduced ? tgt[i * 2 + 1] : Math.random() * H;
        }
        first = false;
      } else {
        for (let i = 0; i < n; i++) {
          pos[i * 2] *= W / oldW;
          pos[i * 2 + 1] *= H / oldH;
        }
      }
      render();
    };
    const ro = new ResizeObserver(layout);
    ro.observe(mount);
    layout();
    // Re-shape once web fonts have loaded, so words use the real font.
    document.fonts?.ready.then(() => {
      if (mount.isConnected) {
        setTargets();
        if (reduced) {
          pos.set(tgt);
          render();
        }
      }
    });

    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      mouse.active = mouse.x > -mouseRadius && mouse.y > -mouseRadius && mouse.x < r.width + mouseRadius && mouse.y < r.height + mouseRadius;
    };
    const onLeave = () => (mouse.active = false);
    if (!reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    let raf = 0;
    let running = false;
    let last = 0;
    let sinceSwap = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      sinceSwap += dt * 1000;
      if (list.length > 1 && sinceSwap > interval) {
        sinceSwap = 0;
        word = (word + 1) % list.length;
        setTargets();
        // A small outward kick so the morph bursts before regrouping.
        for (let i = 0; i < n; i++) {
          vel[i * 2] += (Math.random() - 0.5) * 6;
          vel[i * 2 + 1] += (Math.random() - 0.5) * 6;
        }
      }
      step(dt);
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
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteBuffer(dataBuf);
      gl.deleteBuffer(seedBuf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [wordKey, c0, c1, particleCount, particleSize, interval, fontWeight, fontFamily, mouseRadius, mouseForce, swirl]);

  return (
    <div
      ref={mountRef}
      className={className}
      role="img"
      aria-label={words.join(", ")}
      style={{ position: "relative", width: "100%", height, overflow: "hidden" }}
    />
  );
}
