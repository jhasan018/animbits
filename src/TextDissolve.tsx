"use client";

import { useEffect, useRef } from "react";

type TextDissolveProps = {
  text: string;
  /** Classes for the text (font, size, color). */
  className?: string;
  /**
   * "scroll": burns away as it scrolls from the middle of the screen to the top (and comes back when you scroll back).
   * "hover": burns away while hovered, reforms on leave.
   * "loop": burns and reforms on its own, over and over.
   */
  trigger?: "scroll" | "hover" | "loop";
  /** Color of the burning edge. */
  glowColor?: string;
  /** Color sparks cool down to. */
  emberColor?: string;
  /** Number of sparks. */
  sparkCount?: number;
  /** Spark size, in px. */
  sparkSize?: number;
  /** How far sparks fly, in px. */
  spread?: number;
  /** Seconds for one burn in hover/loop mode. */
  duration?: number;
};

const QUAD_VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// The text, eaten away where the burn field is below the front, with a hot rim at the edge.
const TEXT_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uText;
uniform sampler2D uField;
uniform vec4 uBox;     // text box in uv: x0, y0, x1, y1 (y down)
uniform float uFront;
uniform float uEdge;
uniform vec3 uGlow;
out vec4 o;
void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 t = texture(uText, uv);
  vec2 f = (uv - uBox.xy) / (uBox.zw - uBox.xy);
  float T = texture(uField, clamp(f, 0.0, 1.0)).r;
  if (T < uFront) discard;
  float rim = 1.0 - smoothstep(0.0, uEdge, T - uFront);
  vec3 col = mix(t.rgb / max(t.a, 1e-4), uGlow * 1.6, rim);
  o = vec4(col * t.a, t.a);
}`;

// Sparks: everything is computed from the burn front, so scrolling back reverses them exactly.
const SPARK_VERT = `#version 300 es
in vec2 aStart;   // css px
in vec2 aDir;
in float aT;      // burn threshold of this spark's spot
in float aSeed;
uniform vec2 uRes;
uniform float uFront;
uniform float uLife;
uniform float uSpread;
uniform float uSize;
uniform float uDpr;
out float vAge;
out float vSeed;
void main() {
  float age = (uFront - aT) / uLife;
  vAge = age;
  vSeed = aSeed;
  if (age < 0.0 || age > 1.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; return; }
  float e = 1.0 - (1.0 - age) * (1.0 - age);
  vec2 p = aStart + aDir * uSpread * e;
  p.y -= uSpread * 0.6 * age * age * (0.5 + aSeed);   // heat rises
  p.x += sin(age * 9.0 + aSeed * 20.0) * 6.0 * age;    // flicker
  vec2 clip = p / uRes * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = uSize * uDpr * (1.0 - age * 0.6) * (0.6 + aSeed * 0.8);
}`;

const SPARK_FRAG = `#version 300 es
precision mediump float;
in float vAge;
in float vSeed;
uniform vec3 uGlow;
uniform vec3 uEmber;
out vec4 o;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * (1.0 - vAge);
  vec3 col = mix(vec3(1.0, 0.95, 0.8), mix(uGlow, uEmber, vAge), smoothstep(0.0, 0.35, vAge));
  o = vec4(col * a, a);
}`;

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

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// Burn field: mostly a left-to-right sweep, roughened with value noise so the edge looks organic.
const FW = 128;
const FH = 48;
function makeField() {
  const rnd = new Float32Array(17 * 9).map(() => Math.random());
  const noise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const g = (a: number, b: number) => rnd[(b % 9) * 17 + (a % 17)];
    return (g(ix, iy) * (1 - sx) + g(ix + 1, iy) * sx) * (1 - sy) + (g(ix, iy + 1) * (1 - sx) + g(ix + 1, iy + 1) * sx) * sy;
  };
  const field = new Float32Array(FW * FH);
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const u = x / (FW - 1);
      const v = y / (FH - 1);
      const n = 0.65 * noise(u * 8, v * 4) + 0.35 * noise(u * 16, v * 8);
      field[y * FW + x] = Math.min(1, Math.max(0, 0.72 * u + 0.28 * n));
    }
  }
  return field;
}

export default function TextDissolve({
  text,
  className = "",
  trigger = "scroll",
  glowColor = "#ffb347",
  emberColor = "#ff3d00",
  sparkCount = 4000,
  sparkSize = 3.5,
  spread = 90,
  duration = 1.6,
}: TextDissolveProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const label = textRef.current;
    if (!root || !label) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    let textProg: WebGLProgram;
    let sparkProg: WebGLProgram;
    try {
      textProg = createProgram(gl, QUAD_VERT, TEXT_FRAG);
      sparkProg = createProgram(gl, SPARK_VERT, SPARK_FRAG);
    } catch (err) {
      console.warn("[TextDissolve]", err);
      return;
    }
    root.appendChild(canvas);
    label.style.opacity = "0";

    const EDGE = 0.06;
    const LIFE = 0.28;
    const field = makeField();
    const glow = hexToRgb(glowColor);
    const ember = hexToRgb(emberColor);

    // Text quad.
    const quadVao = gl.createVertexArray();
    gl.bindVertexArray(quadVao);
    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const qLoc = gl.getAttribLocation(textProg, "aPos");
    gl.enableVertexAttribArray(qLoc);
    gl.vertexAttribPointer(qLoc, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(textProg);
    const tU = (n: string) => gl.getUniformLocation(textProg, n);
    gl.uniform1i(tU("uText"), 0);
    gl.uniform1i(tU("uField"), 1);
    gl.uniform1f(tU("uEdge"), EDGE);
    gl.uniform3fv(tU("uGlow"), glow);
    const uBox = tU("uBox");
    const uFrontText = tU("uFront");

    const textTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, textTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fieldTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fieldTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, FW, FH, 0, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(field, (v) => Math.round(v * 255)));
    gl.activeTexture(gl.TEXTURE0);

    // Sparks.
    const sparkVao = gl.createVertexArray();
    const sparkBuf = gl.createBuffer();
    gl.useProgram(sparkProg);
    const sU = (n: string) => gl.getUniformLocation(sparkProg, n);
    gl.uniform1f(sU("uLife"), LIFE);
    gl.uniform1f(sU("uSpread"), spread);
    gl.uniform1f(sU("uSize"), sparkSize);
    gl.uniform3fv(sU("uGlow"), glow);
    gl.uniform3fv(sU("uEmber"), ember);
    const uResSpark = sU("uRes");
    const uDpr = sU("uDpr");
    const uFrontSpark = sU("uFront");
    let sparkN = 0;

    const raster = document.createElement("canvas");
    let pad = 0;

    const rasterize = () => {
      const cs = getComputedStyle(label);
      const rect = label.getBoundingClientRect();
      const fontSize = parseFloat(cs.fontSize) || 16;
      pad = Math.ceil(Math.max(spread * 1.3, fontSize * 0.6));
      const tw = Math.ceil(rect.width);
      const th = Math.ceil(rect.height);
      const W = tw + pad * 2;
      const H = th + pad * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = raster.width = Math.max(1, Math.round(W * dpr));
      canvas.height = raster.height = Math.max(1, Math.round(H * dpr));
      canvas.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${W}px;height:${H}px;pointer-events:none`;
      const ctx = raster.getContext("2d", { willReadFrequently: true })!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in ctx && cs.letterSpacing !== "normal") (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing;
      ctx.fillStyle = cs.color;
      ctx.textBaseline = "middle";
      ctx.fillText(text, pad, pad + th / 2);

      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, raster);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(textProg);
      gl.uniform4f(uBox, pad / W, pad / H, (pad + tw) / W, (pad + th) / H);

      // Sparks start on the text's filled pixels and inherit the burn threshold of their spot.
      const img = ctx.getImageData(0, 0, raster.width, raster.height).data;
      const filled: number[] = [];
      const stepPx = Math.max(1, Math.round(dpr * 1.5));
      for (let y = 0; y < raster.height; y += stepPx)
        for (let x = 0; x < raster.width; x += stepPx) if (img[(y * raster.width + x) * 4 + 3] > 140) filled.push(x / dpr, y / dpr);
      const count = Math.min(sparkCount, filled.length / 2);
      const data = new Float32Array(count * 6);
      for (let i = 0; i < count; i++) {
        const k = Math.floor(Math.random() * (filled.length / 2));
        const x = filled[k * 2];
        const y = filled[k * 2 + 1];
        const fu = Math.min(FW - 1, Math.max(0, Math.round(((x - pad) / tw) * (FW - 1))));
        const fv = Math.min(FH - 1, Math.max(0, Math.round(((y - pad) / th) * (FH - 1))));
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4; // mostly upward
        const s = 0.3 + Math.random() * 0.7;
        data.set([x, y, Math.cos(a) * s, Math.sin(a) * s, field[fv * FW + fu], Math.random()], i * 6);
      }
      sparkN = count;
      gl.bindVertexArray(sparkVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, sparkBuf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const attr = (name: string, size: number, offset: number) => {
        const l = gl.getAttribLocation(sparkProg, name);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, size, gl.FLOAT, false, 24, offset);
      };
      attr("aStart", 2, 0);
      attr("aDir", 2, 8);
      attr("aT", 1, 16);
      attr("aSeed", 1, 20);
      gl.useProgram(sparkProg);
      gl.uniform2f(uResSpark, W, H);
      gl.uniform1f(uDpr, dpr);
    };

    let progress = 0;
    const render = () => {
      // Front runs from just before 0 (intact) to past 1 + spark life (fully gone, sparks finished).
      const front = -EDGE + progress * (1 + EDGE + LIFE);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.useProgram(textProg);
      gl.uniform1f(uFrontText, front);
      gl.bindVertexArray(quadVao);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, fieldTex);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textTex);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (sparkN > 0 && progress > 0) {
        gl.useProgram(sparkProg);
        gl.uniform1f(uFrontSpark, front);
        gl.bindVertexArray(sparkVao);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.drawArrays(gl.POINTS, 0, sparkN);
      }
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

    let raf = 0;
    let running = false;
    let visible = false;
    let target = 0;
    let last = 0;
    let loopT = 0;

    const scrollProgress = () => {
      const r = label.getBoundingClientRect();
      const vh = window.innerHeight;
      const center = r.top + r.height / 2;
      // Intact until it passes 45% of the screen height, fully burnt at 5%.
      return Math.min(1, Math.max(0, (vh * 0.45 - center) / (vh * 0.4)));
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (trigger === "loop") {
        loopT = (loopT + dt / (duration * 2 + 1.2)) % 1;
        // burn, hold empty, reform, hold full
        const t = loopT * (duration * 2 + 1.2);
        progress = t < duration ? t / duration : t < duration + 0.6 ? 1 : t < duration * 2 + 0.6 ? 1 - (t - duration - 0.6) / duration : 0;
      } else {
        const speed = 1 / Math.max(0.1, duration);
        const delta = target - progress;
        progress += Math.sign(delta) * Math.min(Math.abs(delta), dt * speed * (trigger === "scroll" ? 3 : 1));
      }
      render();
      if (trigger === "loop" || Math.abs(target - progress) > 1e-4) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const wake = () => {
      if (running || !visible) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      target = scrollProgress();
      wake();
    };
    const onEnter = () => {
      target = 1;
      wake();
    };
    const onLeave = () => {
      target = 0;
      wake();
    };
    if (trigger === "scroll") {
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      progress = target = scrollProgress();
      render();
    } else if (trigger === "hover") {
      root.addEventListener("pointerenter", onEnter);
      root.addEventListener("pointerleave", onLeave);
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          if (trigger === "scroll") target = scrollProgress();
          wake();
        } else {
          cancelAnimationFrame(raf);
          running = false;
        }
      },
      { rootMargin: "20% 0px" },
    );
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(textTex);
      gl.deleteTexture(fieldTex);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(sparkBuf);
      gl.deleteVertexArray(quadVao);
      gl.deleteVertexArray(sparkVao);
      gl.deleteProgram(textProg);
      gl.deleteProgram(sparkProg);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      label.style.opacity = "";
    };
  }, [text, trigger, glowColor, emberColor, sparkCount, sparkSize, spread, duration]);

  return (
    <span ref={rootRef} className={className} style={{ position: "relative", display: "inline-block" }}>
      <span ref={textRef} style={{ whiteSpace: "nowrap" }}>
        {text}
      </span>
    </span>
  );
}
