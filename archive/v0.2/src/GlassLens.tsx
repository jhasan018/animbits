"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type GlassLensProps = {
  /** Image seen through the glass. Images from another domain must send CORS headers. */
  src: string;
  /** Alt text (required for accessibility). */
  alt: string;
  /** Classes for the frame. Give it a size. */
  className?: string;
  style?: CSSProperties;
  /** Lens shape. */
  shape?: "circle" | "pill" | "square";
  /** Lens size (circle diameter / shape height), in px. */
  size?: number;
  /** How strongly the edges bend the image. */
  refraction?: number;
  /** Rainbow fringing at the edges (0 = none). */
  dispersion?: number;
  /** Zoom inside the lens (1 = none). */
  magnify?: number;
  /** When not hovered, the lens drifts slowly on its own. */
  drift?: boolean;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImage;
uniform vec2 uRes;       // css px
uniform vec2 uCover;
uniform vec2 uCenter;    // css px, y down
uniform vec2 uHalf;      // half size of the lens, css px
uniform float uCorner;   // corner radius, css px
uniform float uRefract;
uniform float uDisp;
uniform float uMag;
out vec4 o;

float sdRound(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec3 img(vec2 px) {
  vec2 uv = px / uRes;
  uv = (vec2(uv.x, 1.0 - uv.y) - 0.5) * uCover + 0.5;
  return texture(uImage, uv).rgb;
}
void main() {
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uRes;
  vec2 p = px - uCenter;
  float sd = sdRound(p, uHalf, uCorner);
  float bevel = min(uHalf.x, uHalf.y) * 0.45;

  // Outside: the plain image, plus a soft shadow under the glass.
  vec3 col = img(px);
  float shadow = sdRound(p - vec2(0.0, bevel * 0.25), uHalf, uCorner);
  col *= 1.0 - 0.35 * exp(-max(shadow, 0.0) / (bevel * 0.6)) * step(0.0, sd);

  if (sd < 0.0) {
    // Inside: a domed bevel. Depth 0 at the rim, 1 on the flat top.
    float t = clamp(-sd / bevel, 0.0, 1.0);
    float h = sqrt(1.0 - (1.0 - t) * (1.0 - t));
    vec2 e = vec2(1.0, 0.0);
    vec2 grad = normalize(vec2(
      sdRound(p + e.xy, uHalf, uCorner) - sdRound(p - e.xy, uHalf, uCorner),
      sdRound(p + e.yx, uHalf, uCorner) - sdRound(p - e.yx, uHalf, uCorner)) + 1e-5);
    float bend = (1.0 - h) * uRefract * bevel;
    vec2 base = uCenter + p / uMag;
    vec2 off = -grad * bend;
    vec3 c = vec3(
      img(base + off * (1.0 + uDisp)).r,
      img(base + off).g,
      img(base + off * (1.0 - uDisp)).b);
    // Glass: slight cool tint, bright rim, and a highlight from the top-left.
    c = mix(c, c * vec3(0.96, 0.99, 1.04), 0.6);
    float rim = pow(1.0 - h, 3.0);
    c += rim * 0.35;
    float spec = pow(max(dot(-grad, normalize(vec2(-0.6, -0.8))), 0.0), 6.0) * (1.0 - h);
    c += spec * 0.9;
    c += smoothstep(1.5, 0.0, -sd) * 0.4; // crisp outer edge line
    col = c;
  }
  o = vec4(col, 1.0);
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
  gl.bindAttribLocation(p, 0, "aPos");
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

export default function GlassLens({
  src,
  alt,
  className = "",
  style,
  shape = "circle",
  size = 180,
  refraction = 0.9,
  dispersion = 0.12,
  magnify = 1.25,
  drift = true,
}: GlassLensProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const imgEl = imgRef.current;
    if (!root || !imgEl) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let cleanup = () => {};

    const setup = (image: HTMLImageElement) => {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
      if (!gl) return;
      let program: WebGLProgram;
      try {
        program = createProgram(gl, VERT, FRAG);
      } catch (err) {
        console.warn("[GlassLens]", err);
        return;
      }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      } catch (err) {
        console.warn("[GlassLens] image could not be used as a texture (CORS?)", err);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return;
      }
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.useProgram(program);
      const u = (n: string) => gl.getUniformLocation(program, n);
      gl.uniform1i(u("uImage"), 0);
      gl.uniform1f(u("uRefract"), refraction);
      gl.uniform1f(u("uDisp"), dispersion);
      gl.uniform1f(u("uMag"), Math.max(0.5, magnify));
      const h = size / 2;
      const half = shape === "pill" ? [h * 1.9, h] : [h, h];
      gl.uniform2f(u("uHalf"), half[0], half[1]);
      gl.uniform1f(u("uCorner"), shape === "square" ? h * 0.3 : h);
      const uCenter = u("uCenter");

      let W = 1;
      let H = 1;
      const lens = { x: 0, y: 0, tx: 0, ty: 0 };
      const render = () => {
        gl.uniform2f(uCenter, lens.x, lens.y);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = Math.max(1, root.clientWidth);
        H = Math.max(1, root.clientHeight);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(u("uRes"), W, H);
        const ca = W / H;
        const ia = image.naturalWidth / Math.max(1, image.naturalHeight);
        gl.uniform2f(u("uCover"), ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1);
        if (!hovered) {
          lens.x = lens.tx = W / 2;
          lens.y = lens.ty = H / 2;
        }
        render();
      };

      let hovered = false;
      let elapsed = 0;
      const ro = new ResizeObserver(resize);
      ro.observe(root);
      resize();
      root.appendChild(canvas);
      imgEl.style.opacity = "0";

      let raf = 0;
      let running = false;
      let visible = true;
      let last = 0;
      const tick = (now: number) => {
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;
        elapsed += dt;
        if (!hovered && drift) {
          // Lazy figure-eight around the middle while nobody is pointing.
          lens.tx = W / 2 + Math.sin(elapsed * 0.5) * W * 0.25;
          lens.ty = H / 2 + Math.sin(elapsed * 1.0) * H * 0.18;
        }
        const f = Math.min(1, dt * 7);
        lens.x += (lens.tx - lens.x) * f;
        lens.y += (lens.ty - lens.y) * f;
        render();
        const settled = Math.abs(lens.tx - lens.x) + Math.abs(lens.ty - lens.y) < 0.05;
        if ((drift && !hovered) || !settled) raf = requestAnimationFrame(tick);
        else running = false;
      };
      const wake = () => {
        if (running || !visible || reduced) return;
        running = true;
        last = 0;
        raf = requestAnimationFrame(tick);
      };
      const onMove = (e: PointerEvent) => {
        const r = root.getBoundingClientRect();
        hovered = true;
        lens.tx = e.clientX - r.left;
        lens.ty = e.clientY - r.top;
        wake();
      };
      const onLeave = () => {
        hovered = false;
        if (!drift) {
          lens.tx = W / 2;
          lens.ty = H / 2;
        }
        wake();
      };
      if (!reduced) {
        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);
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

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        root.removeEventListener("pointermove", onMove);
        root.removeEventListener("pointerleave", onLeave);
        gl.deleteTexture(tex);
        gl.deleteBuffer(buf);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(program);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        canvas.remove();
        imgEl.style.opacity = "";
      };
    };

    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => {
      if (!disposed) setup(image);
    };
    image.src = src;
    return () => {
      disposed = true;
      image.onload = null;
      cleanup();
    };
  }, [src, shape, size, refraction, dispersion, magnify, drift]);

  return (
    <div ref={rootRef} className={className} style={{ ...style, position: "relative", overflow: "hidden" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        draggable={false}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
    </div>
  );
}
