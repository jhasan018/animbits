"use client";

import { useEffect, useRef } from "react";

type GlitchTextProps = {
  text: string;
  /** Classes for the text (font, size, color). */
  className?: string;
  /** The two split colors. */
  colors?: [string, string];
  /** How violent the glitch is (1 = default). */
  intensity?: number;
  /** 0–1, roughly how much of the time it is glitching. */
  frequency?: number;
  /** Glitch all the time, or only while hovered. */
  trigger?: "always" | "hover";
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Digital corruption: torn horizontal blocks, RGB tearing, scanlines, static and dropouts.
const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uText;
uniform vec2 uRes;       // css px
uniform float uAmount;   // 0 calm .. 1 full glitch
uniform float uSeed;     // changes every glitch "frame"
uniform float uTime;
uniform vec3 uC1;
uniform vec3 uC2;
out vec4 o;

float h11(float x) { return fract(sin(x * 127.1 + uSeed * 311.7) * 43758.5453); }
float h21(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + uSeed * 91.7) * 43758.5453); }

vec4 tex(vec2 uv) { return texture(uText, clamp(uv, 0.0, 1.0)); }

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 px = uv * uRes;
  float g = uAmount;

  // Torn blocks: random bands of rows slide sideways.
  float band = floor(px.y / mix(18.0, 5.0, h11(3.0)) + h11(1.0) * 10.0);
  float tear = step(1.0 - 0.35 * g, h11(band)) * (h11(band + 7.0) - 0.5) * 0.18 * g;
  // A few wide blocks jump much further.
  float block = step(0.93, h21(floor(px / vec2(60.0, 14.0)))) * (h11(band + 3.0) - 0.5) * 0.4 * g;
  vec2 st = uv + vec2(tear + block, 0.0);

  float split = (0.006 + 0.02 * h11(5.0)) * g;
  vec4 base = tex(st);
  vec4 r = tex(st + vec2(split, 0.0));
  vec4 b = tex(st - vec2(split, 0.0));

  vec3 col = base.rgb;
  float a = base.a;
  // Colored ghosts where the channels separate.
  col += uC1 * max(r.a - base.a, 0.0) + uC2 * max(b.a - base.a, 0.0);
  a = max(a, max(r.a, b.a) * g);

  // Dropouts: whole bands vanish for a frame.
  a *= 1.0 - step(0.97, h11(band + 11.0)) * g;
  // Scanlines and static.
  float scan = 0.85 + 0.15 * sin(px.y * 3.14159);
  float grain = (h21(px + uTime) - 0.5) * 0.5 * g;
  col = col * mix(1.0, scan, g) + grain * a;
  o = vec4(clamp(col, 0.0, 1.0) * a, a);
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

export default function GlitchText({
  text,
  className = "",
  colors = ["#ff2a6d", "#05d9e8"],
  intensity = 1,
  frequency = 0.3,
  trigger = "always",
}: GlitchTextProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [c1, c2] = colors;

  useEffect(() => {
    const root = rootRef.current;
    const label = labelRef.current;
    if (!root || !label) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    let prog: WebGLProgram;
    try {
      prog = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[GlitchText]", err);
      return;
    }
    root.appendChild(canvas);
    // The real text stays in the DOM (selectable, read by screen readers); only its paint is replaced.
    label.style.opacity = "0";

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform1i(u("uText"), 0);
    gl.uniform3fv(u("uC1"), hexToRgb(c1));
    gl.uniform3fv(u("uC2"), hexToRgb(c2));
    const uAmount = u("uAmount");
    const uSeed = u("uSeed");
    const uTime = u("uTime");
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const raster = document.createElement("canvas");
    // Room on each side so torn blocks can slide out past the letters.
    let padX = 0;
    let padY = 0;
    const rasterize = () => {
      const cs = getComputedStyle(label);
      const rect = label.getBoundingClientRect();
      const fs = parseFloat(cs.fontSize) || 16;
      padX = Math.ceil(fs * 0.6 * intensity);
      padY = Math.ceil(fs * 0.15);
      const W = Math.ceil(rect.width) + padX * 2;
      const H = Math.ceil(rect.height) + padY * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = raster.width = Math.max(1, Math.round(W * dpr));
      canvas.height = raster.height = Math.max(1, Math.round(H * dpr));
      canvas.style.cssText = `position:absolute;left:${-padX}px;top:${-padY}px;width:${W}px;height:${H}px;pointer-events:none`;
      const ctx = raster.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in ctx && cs.letterSpacing !== "normal") (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing;
      ctx.fillStyle = cs.color;
      ctx.textBaseline = "middle";
      ctx.fillText(text, padX, padY + rect.height / 2);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, raster);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("uRes"), W, H);
    };

    let amount = 0;
    let elapsed = 0;
    let seed = 0;
    const render = () => {
      gl.uniform1f(uAmount, amount * Math.min(2, intensity));
      gl.uniform1f(uSeed, seed);
      gl.uniform1f(uTime, elapsed);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const ro = new ResizeObserver(() => {
      rasterize();
      render();
    });
    ro.observe(label);
    rasterize();
    render();
    document.fonts?.ready.then(() => {
      if (root.isConnected) {
        rasterize();
        render();
      }
    });

    const f = Math.min(0.95, Math.max(0.02, frequency));
    const avgBurst = 0.35;
    const avgIdle = (avgBurst * (1 - f)) / f;
    let glitching = false;
    let phaseEnd = 0.3 + Math.random() * avgIdle;
    let nextSeed = 0;
    let hovered = false;
    let raf = 0;
    let running = false;
    let visible = true;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      elapsed += dt;
      const active = trigger === "always" || hovered;
      if (!active) glitching = false;
      else if (elapsed >= phaseEnd) {
        glitching = !glitching;
        phaseEnd = elapsed + (glitching ? avgBurst : avgIdle) * (0.4 + Math.random() * 1.2);
      }
      // Glitch frames change in jumpy steps, not smoothly.
      if (glitching && elapsed >= nextSeed) {
        seed = Math.random() * 100;
        nextSeed = elapsed + 0.04 + Math.random() * 0.06;
        amount = 0.5 + Math.random() * 0.5;
      }
      if (!glitching) amount = Math.max(0, amount - dt * 8);
      render();
      if (trigger === "always" || hovered || amount > 0) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const wake = () => {
      if (running || !visible) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const onEnter = () => {
      hovered = true;
      glitching = true;
      phaseEnd = elapsed + avgBurst;
      wake();
    };
    const onLeave = () => (hovered = false);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        if (trigger === "always") wake();
      } else {
        cancelAnimationFrame(raf);
        running = false;
      }
    });
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      label.style.opacity = "";
    };
  }, [text, c1, c2, intensity, frequency, trigger]);

  return (
    <span ref={rootRef} className={className} style={{ position: "relative", display: "inline-block" }}>
      <span ref={labelRef} style={{ whiteSpace: "pre" }}>
        {text}
      </span>
    </span>
  );
}
