"use client";

import { useEffect, useRef, type CSSProperties } from "react";

type ImageDistortionProps = {
  /** Image URL. Images from another domain must send CORS headers (or be served from your own site). */
  src: string;
  /** Alt text (required for accessibility). */
  alt: string;
  /** Classes for the frame. Give it a size, e.g. width + aspect-ratio or height. */
  className?: string;
  style?: CSSProperties;
  /** How far the image smears under the cursor (1 = default). */
  intensity?: number;
  /** Size of the cursor's brush, as a fraction of the image width. */
  radius?: number;
  /** 0–1, how long the liquid trail lingers (higher = longer). */
  persistence?: number;
  /** RGB split along the smear (0 = off). */
  rgbShift?: number;
};

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Flow map: a low-res texture holding a fading velocity field painted by the cursor.
const FLOW_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uPrev;
uniform vec2 uMouse;     // uv
uniform vec2 uVel;       // uv per frame
uniform float uAspect;   // width / height
uniform float uRadius;
uniform float uDecay;
out vec4 o;
void main() {
  vec2 prev = texture(uPrev, vUv).rg * 2.0 - 1.0;
  vec2 d = vUv - uMouse;
  d.x *= uAspect;
  float w = exp(-dot(d, d) / (uRadius * uRadius));
  vec2 v = prev * uDecay;
  // Dead zone: 8-bit storage would otherwise leave a tiny permanent smear.
  v = sign(v) * max(abs(v) - 0.006, 0.0);
  v += uVel * w * 12.0;
  o = vec4(clamp(v, -1.0, 1.0) * 0.5 + 0.5, 0.0, 1.0);
}`;

const SHOW_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImage;
uniform sampler2D uFlow;
uniform vec2 uCover;     // object-fit: cover scale
uniform float uAmount;
uniform float uShift;
out vec4 o;
void main() {
  vec2 flow = texture(uFlow, vUv).rg * 2.0 - 1.0;
  vec2 uv = (vUv - 0.5) * uCover + 0.5;
  vec2 off = flow * uAmount;
  vec2 base = uv - off;
  float r = texture(uImage, base - off * uShift).r;
  vec4 g = texture(uImage, base);
  float b = texture(uImage, base + off * uShift).b;
  // A faint highlight on the moving liquid makes it read as wet.
  float sheen = length(flow) * 0.12;
  o = vec4(vec3(r, g.g, b) + sheen, 1.0);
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
  gl.bindAttribLocation(p, 0, "aPos"); // both programs share the same quad buffer
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link error");
  return p;
}

const FLOW_SIZE = 128;

export default function ImageDistortion({
  src,
  alt,
  className = "",
  style,
  intensity = 1,
  radius = 0.12,
  persistence = 0.92,
  rgbShift = 1,
}: ImageDistortionProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const imgEl = imgRef.current;
    if (!root || !imgEl) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let disposed = false;
    let cleanup = () => {};

    const setup = (image: HTMLImageElement) => {
      const canvas = document.createElement("canvas");
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
      if (!gl) return;
      let flowProg: WebGLProgram;
      let showProg: WebGLProgram;
      try {
        flowProg = createProgram(gl, VERT, FLOW_FRAG);
        showProg = createProgram(gl, VERT, SHOW_FRAG);
      } catch (err) {
        console.warn("[ImageDistortion]", err);
        return;
      }

      const imageTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, imageTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      } catch (err) {
        // Cross-origin image without CORS: keep the plain <img>.
        console.warn("[ImageDistortion] image could not be used as a texture (CORS?)", err);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return;
      }
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);

      // Two flow textures, swapped every frame (read one, write the other).
      const neutral = new Uint8Array(FLOW_SIZE * FLOW_SIZE * 4).fill(128);
      const flows = [0, 1].map(() => {
        const tex = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FLOW_SIZE, FLOW_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, neutral);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fbo = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
        return { tex, fbo };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      let read = 0;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

      const fu = (n: string) => gl.getUniformLocation(flowProg, n);
      const su = (n: string) => gl.getUniformLocation(showProg, n);
      gl.useProgram(flowProg);
      gl.uniform1i(fu("uPrev"), 0);
      gl.uniform1f(fu("uRadius"), radius);
      gl.uniform1f(fu("uDecay"), Math.max(0, Math.min(0.99, persistence)));
      gl.useProgram(showProg);
      gl.uniform1i(su("uImage"), 0);
      gl.uniform1i(su("uFlow"), 1);
      gl.uniform1f(su("uAmount"), 0.06 * intensity);
      gl.uniform1f(su("uShift"), 0.35 * rgbShift);

      let W = 1;
      let H = 1;
      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = Math.max(1, root.clientWidth);
        H = Math.max(1, root.clientHeight);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        const ca = W / H;
        const ia = image.naturalWidth / Math.max(1, image.naturalHeight);
        gl.useProgram(showProg);
        gl.uniform2f(su("uCover"), ca > ia ? 1 : ca / ia, ca > ia ? ia / ca : 1);
        gl.useProgram(flowProg);
        gl.uniform1f(fu("uAspect"), ca);
      };

      const mouse = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, inside: false };
      let energy = 0;
      const frame = () => {
        // 1) advance the flow map
        const vx = mouse.inside ? mouse.x - mouse.px : 0;
        const vy = mouse.inside ? mouse.y - mouse.py : 0;
        mouse.px = mouse.x;
        mouse.py = mouse.y;
        gl.useProgram(flowProg);
        gl.uniform2f(fu("uMouse"), mouse.x, mouse.y);
        gl.uniform2f(fu("uVel"), vx, vy);
        gl.bindFramebuffer(gl.FRAMEBUFFER, flows[1 - read].fbo);
        gl.viewport(0, 0, FLOW_SIZE, FLOW_SIZE);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, flows[read].tex);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        read = 1 - read;
        // 2) draw the image through it
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.useProgram(showProg);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, imageTex);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, flows[read].tex);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        energy = energy * persistence + Math.hypot(vx, vy) * 50;
      };

      const ro = new ResizeObserver(() => {
        resize();
        frame();
      });
      ro.observe(root);
      resize();
      frame();
      root.appendChild(canvas);
      // Keep the <img> in the page (screen readers still get its alt text), just not painted.
      imgEl.style.opacity = "0";

      let raf = 0;
      let running = false;
      let visible = true;
      const tick = () => {
        frame();
        // Sleep once the liquid has fully settled; the next pointer move wakes it.
        if (mouse.inside || energy > 0.002) raf = requestAnimationFrame(tick);
        else running = false;
      };
      const wake = () => {
        if (running || !visible) return;
        running = true;
        raf = requestAnimationFrame(tick);
      };
      const onMove = (e: PointerEvent) => {
        const r = root.getBoundingClientRect();
        mouse.x = (e.clientX - r.left) / r.width;
        mouse.y = 1 - (e.clientY - r.top) / r.height;
        if (!mouse.inside) {
          mouse.px = mouse.x;
          mouse.py = mouse.y;
        }
        mouse.inside = true;
        wake();
      };
      const onLeave = () => {
        mouse.inside = false;
        wake();
      };
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerleave", onLeave);
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) {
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
        flows.forEach((f) => {
          gl.deleteFramebuffer(f.fbo);
          gl.deleteTexture(f.tex);
        });
        gl.deleteTexture(imageTex);
        gl.deleteBuffer(buf);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(flowProg);
        gl.deleteProgram(showProg);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        canvas.remove();
        imgEl.style.opacity = "";
      };
    };

    // Load a CORS-enabled copy for WebGL; the visible <img> stays as the fallback.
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
  }, [src, intensity, radius, persistence, rgbShift]);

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
