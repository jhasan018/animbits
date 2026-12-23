"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type LiquidImageProps = {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  /** How strongly the picture bends under the cursor, 0–1. */
  strength?: number;
  /** Size of the ripple around the cursor, as a share of the picture's width. */
  radius?: number;
  /** 0–1, how far the red and blue split apart when the cursor moves fast. */
  rgbSplit?: number;
  /** Also ripple while the page scrolls fast. */
  onScroll?: boolean;
  /** Corner radius, in px. */
  rounded?: number;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes;      // canvas px
uniform vec2 uImg;      // image px
uniform vec2 uMouse;    // 0..1
uniform vec2 uVel;      // cursor velocity, uv per frame (smoothed)
uniform float uAmt;     // 0..1 how active
uniform float uRadius;
uniform float uStrength;
uniform float uSplit;
uniform float uScroll;  // scroll speed, signed
uniform float uTime;
out vec4 o;

// object-fit: cover
vec2 cover(vec2 uv) {
  float ra = uRes.x / uRes.y, ia = uImg.x / uImg.y;
  vec2 s = ra > ia ? vec2(1.0, ia / ra) : vec2(ra / ia, 1.0);
  return (uv - 0.5) * s + 0.5;
}

void main() {
  vec2 uv = vUv;
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 d = (uv - uMouse) * asp;
  float dist = length(d);
  float fall = smoothstep(uRadius, 0.0, dist);
  // A lens that pulls toward the cursor, plus rings that run outward with the motion.
  vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
  float ring = sin(dist * 38.0 - uTime * 6.0) * 0.5 + 0.5;
  vec2 off = -dir * fall * (0.035 + 0.02 * ring) * uStrength * uAmt;
  off += uVel * fall * 2.5 * uStrength;
  // Scroll: a soft vertical wave across the whole picture.
  off.y += sin(uv.x * 9.0 + uTime * 3.0) * 0.012 * uScroll;
  float split = (length(uVel) * 18.0 + abs(uScroll) * 0.6) * uSplit * (0.3 + fall);
  vec2 sdir = length(uVel) > 0.0001 ? normalize(uVel) : vec2(0.0, 1.0);
  vec2 base = cover(uv + off);
  float r = texture(uTex, cover(uv + off + sdir * split * 0.02)).r;
  float g = texture(uTex, base).g;
  float b = texture(uTex, cover(uv + off - sdir * split * 0.02)).b;
  o = vec4(r, g, b, 1.0);
}`;

/**
 * A picture that ripples like liquid under the cursor, with a red/blue split when the cursor moves fast
 * (and, if you like, while the page scrolls). The real <img> stays underneath for screen readers,
 * search engines and browsers without WebGL; the GPU only runs while something is moving.
 */
export default function LiquidImage({
  src,
  alt,
  className = "",
  style,
  strength = 0.8,
  radius = 0.35,
  rgbSplit = 0.6,
  onScroll = false,
  rounded = 0,
}: LiquidImageProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .3s";
    const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: false });
    if (!gl) return;

    const make = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      const v = make(gl.VERTEX_SHADER, VERT), f = make(gl.FRAGMENT_SHADER, FRAG);
      gl.attachShader(prog, v);
      gl.attachShader(prog, f);
      gl.linkProgram(prog);
      gl.deleteShader(v);
      gl.deleteShader(f);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
    } catch (e) {
      console.warn("[LiquidImage]", e);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const loc = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = { res: u("uRes"), img: u("uImg"), mouse: u("uMouse"), vel: u("uVel"), amt: u("uAmt"), time: u("uTime"), scroll: u("uScroll") };
    gl.uniform1f(u("uRadius"), radius);
    gl.uniform1f(u("uStrength"), strength);
    gl.uniform1f(u("uSplit"), rgbSplit);
    gl.uniform1i(u("uTex"), 0);

    const tex = gl.createTexture();
    let ready = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";

    const s = { mx: 0.5, my: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0, amt: 0, tamt: 0, scroll: 0, time: 0 };
    let raf = 0, running = false, last = 0, visible = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(root.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(root.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      draw();
    };
    const draw = () => {
      if (!ready) return;
      gl.uniform2f(U.mouse, s.mx, s.my);
      gl.uniform2f(U.vel, s.vx, s.vy);
      gl.uniform1f(U.amt, s.amt);
      gl.uniform1f(U.time, s.time);
      gl.uniform1f(U.scroll, s.scroll);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      s.time += dt;
      const nx = s.mx + (s.tx - s.mx) * 0.18, ny = s.my + (s.ty - s.my) * 0.18;
      s.vx = s.vx * 0.85 + (nx - s.mx) * 0.15;
      s.vy = s.vy * 0.85 + (ny - s.my) * 0.15;
      s.mx = nx;
      s.my = ny;
      s.amt += (s.tamt - s.amt) * 0.08;
      s.scroll *= 0.9;
      draw();
      // Stop once everything has settled; the last frame is the plain picture.
      const busy = s.amt > 0.002 || s.tamt > 0 || Math.abs(s.vx) + Math.abs(s.vy) > 0.00005 || Math.abs(s.scroll) > 0.002;
      if (busy && visible) raf = requestAnimationFrame(tick);
      else {
        running = false;
        if (!s.tamt) {
          s.amt = 0;
          s.vx = s.vy = s.scroll = 0;
          draw();
        }
      }
    };
    const kick = () => {
      if (running || !ready || !visible) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      } catch {
        return; // cross-origin picture without CORS: keep the plain <img>
      }
      gl.uniform2f(U.img, img.naturalWidth, img.naturalHeight);
      ready = true;
      root.appendChild(canvas);
      resize();
      requestAnimationFrame(() => (canvas.style.opacity = "1"));
    };
    img.src = src;

    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      s.tx = (e.clientX - r.left) / r.width;
      s.ty = (e.clientY - r.top) / r.height;
      if (!s.tamt) {
        s.mx = s.tx;
        s.my = s.ty;
      }
      s.tamt = 1;
      kick();
    };
    const onLeave = () => {
      s.tamt = 0;
      kick();
    };
    let lastY = window.scrollY;
    const onScrollEv = () => {
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      s.scroll = Math.max(-1, Math.min(1, s.scroll + dy * 0.01));
      kick();
    };
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    if (onScroll) window.addEventListener("scroll", onScrollEv, { passive: true });
    const ro = new ResizeObserver(resize);
    ro.observe(root);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScrollEv);
      img.onload = null;
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [src, strength, radius, rgbSplit, onScroll]);

  return (
    <div ref={rootRef} className={className} style={{ position: "relative", overflow: "hidden", borderRadius: rounded, ...style }}>
      <img src={src} alt={alt} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
  );
}
