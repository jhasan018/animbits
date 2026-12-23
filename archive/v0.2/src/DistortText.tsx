"use client";

import { useEffect, useRef } from "react";

type DistortTextProps = {
  text: string;
  /** Classes for the text (font, size, color). The effect copies the computed font and color. */
  className?: string;
  /** Strength of the liquid ripple and bulge under the cursor (1 = default). */
  intensity?: number;
  /** Strength of the RGB split when the cursor moves fast (0 = off). */
  chromatic?: number;
  /** Gentle idle wave when nobody is hovering (0 = perfectly still until hovered). */
  idleWave?: number;
  /** Reach of the cursor as a fraction of the text height (2 = twice the line height). */
  radius?: number;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uText;
uniform vec2 uRes;      // canvas size, css px
uniform vec2 uMouse;    // css px, y down
uniform vec2 uVel;      // cursor velocity, css px per frame (smoothed)
uniform float uHover;   // 0..1
uniform float uTime;
uniform float uIntensity;
uniform float uChromatic;
uniform float uIdle;
uniform float uRadius;  // css px
out vec4 o;

void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes; // css px, y down
  vec2 toM = px - uMouse;
  float d = length(toM);
  float fall = exp(-(d * d) / (uRadius * uRadius));

  vec2 off = vec2(0.0);
  // Idle: a slow travelling wave through the letters.
  off.x += sin(px.y * 0.08 + uTime * 1.6) * 1.2 * uIdle;
  off.y += sin(px.x * 0.03 + uTime * 1.1) * 1.6 * uIdle;
  // Hover: a liquid ripple radiating from the cursor, plus a lens-like bulge.
  float ripple = sin(d * 0.12 - uTime * 7.0) * fall;
  off += normalize(toM + 1e-4) * ripple * 3.0 * uIntensity * uHover;
  off -= toM * fall * 0.12 * uIntensity * uHover;
  // Drag: letters smear along the cursor's motion.
  off -= uVel * fall * 0.7 * uIntensity;

  vec2 split = uVel * fall * 0.5 * uChromatic + vec2(1.0, 0.0) * fall * uHover * 1.5 * uChromatic;
  vec2 uv = (px + off) / uRes;
  vec2 uvR = (px + off + split) / uRes;
  vec2 uvB = (px + off - split) / uRes;
  // The texture's first row is the top of the text, matching our y-down coordinates.
  vec4 cR = texture(uText, uvR);
  vec4 cG = texture(uText, uv);
  vec4 cB = texture(uText, uvB);
  float a = max(cG.a, max(cR.a, cB.a));
  o = vec4(cR.r, cG.g, cB.b, a); // premultiplied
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

export default function DistortText({
  text,
  className = "",
  intensity = 1,
  chromatic = 1,
  idleWave = 0.4,
  radius = 1.6,
}: DistortTextProps) {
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
    let program: WebGLProgram;
    try {
      program = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[DistortText]", err);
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
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(program);
    const u = (name: string) => gl.getUniformLocation(program, name);
    const U = {
      res: u("uRes"), mouse: u("uMouse"), vel: u("uVel"), hover: u("uHover"), time: u("uTime"), radius: u("uRadius"),
    };
    gl.uniform1i(u("uText"), 0);
    gl.uniform1f(u("uIntensity"), intensity);
    gl.uniform1f(u("uChromatic"), chromatic);
    gl.uniform1f(u("uIdle"), idleWave);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

    const raster = document.createElement("canvas");
    let W = 1;
    let H = 1;
    let pad = 0;

    // Draw the text, styled exactly like the hidden label, into a texture with room around it.
    const rasterize = () => {
      const cs = getComputedStyle(label);
      const rect = label.getBoundingClientRect();
      const fontSize = parseFloat(cs.fontSize) || 16;
      pad = Math.ceil(fontSize * 0.5);
      W = Math.ceil(rect.width) + pad * 2;
      H = Math.ceil(rect.height) + pad * 2;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = raster.width = Math.max(1, Math.round(W * dpr));
      canvas.height = raster.height = Math.max(1, Math.round(H * dpr));
      canvas.style.cssText = `position:absolute;left:${-pad}px;top:${-pad}px;width:${W}px;height:${H}px;pointer-events:none`;
      const ctx = raster.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      if ("letterSpacing" in ctx && cs.letterSpacing !== "normal") (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing;
      ctx.fillStyle = cs.color;
      ctx.textBaseline = "middle";
      ctx.fillText(text, pad, pad + rect.height / 2);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, raster);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, W, H);
      gl.uniform1f(U.radius, rect.height * radius);
    };

    const mouse = { x: -1e4, y: -1e4, px: -1e4, py: -1e4, vx: 0, vy: 0, hover: 0, target: 0 };
    let elapsed = 0;
    const render = () => {
      gl.uniform2f(U.mouse, mouse.x, mouse.y);
      gl.uniform2f(U.vel, mouse.vx, mouse.vy);
      gl.uniform1f(U.hover, mouse.hover);
      gl.uniform1f(U.time, elapsed);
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

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      const reach = (r.height - pad * 2) * radius;
      mouse.target = mouse.x > -reach && mouse.y > -reach && mouse.x < r.width + reach && mouse.y < r.height + reach ? 1 : 0;
      wake();
    };
    const onLeave = () => {
      mouse.target = 0;
      wake();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);

    let raf = 0;
    let running = false;
    let visible = true;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      elapsed += dt;
      if (mouse.px > -1e3) {
        // Smoothed cursor velocity drives the smear and the RGB split.
        mouse.vx += (Math.max(-25, Math.min(25, mouse.x - mouse.px)) - mouse.vx) * 0.25;
        mouse.vy += (Math.max(-25, Math.min(25, mouse.y - mouse.py)) - mouse.vy) * 0.25;
      }
      mouse.px = mouse.x;
      mouse.py = mouse.y;
      mouse.hover += (mouse.target - mouse.hover) * Math.min(1, dt * 5);
      render();
      // With no idle wave, sleep once the hover has fully faded.
      const settled = mouse.target === 0 && mouse.hover < 0.002 && Math.abs(mouse.vx) + Math.abs(mouse.vy) < 0.01;
      if (idleWave > 0 || !settled) raf = requestAnimationFrame(tick);
      else running = false;
    };
    function wake() {
      if (running || !visible) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else {
        cancelAnimationFrame(raf);
        running = false;
      }
    });
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      label.style.opacity = "";
    };
  }, [text, intensity, chromatic, idleWave, radius]);

  return (
    <span ref={rootRef} className={className} style={{ position: "relative", display: "inline-block" }}>
      <span ref={textRef} style={{ whiteSpace: "nowrap" }}>
        {text}
      </span>
    </span>
  );
}
