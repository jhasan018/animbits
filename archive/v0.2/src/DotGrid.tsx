"use client";

import { useEffect, useRef } from "react";

type DotGridProps = {
  className?: string;
  /** Distance between dots, in px. */
  spacing?: number;
  /** Dot radius, in px. */
  size?: number;
  /** Resting dot color. */
  color?: string;
  /** Color of dots near the cursor and in ripples. */
  activeColor?: string;
  /** Reach of the cursor, in px. */
  radius?: number;
  /** How far (px) dots get pushed away from the cursor. Negative pulls them in. */
  push?: number;
  /** How much lit dots grow (1 = no growth). */
  grow?: number;
  /** Clicks send a shockwave through the grid. */
  ripple?: boolean;
};

const MAX_RIPPLES = 6;

const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

// Every pixel finds the nearest few dots (after displacement) and draws them as soft discs.
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;      // device px
uniform float uDpr;
uniform float uSpacing;
uniform float uSize;
uniform vec3 uColor;
uniform vec3 uActive;
uniform vec3 uMouse;    // x, y (css px, y down), strength 0..1
uniform float uRadius;
uniform float uPush;
uniform float uGrow;
uniform vec4 uRipples[${MAX_RIPPLES}]; // x, y, age (s), alive
out vec4 o;

void main() {
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 cell = floor(px / uSpacing);
  vec3 col = vec3(0.0);
  float alpha = 0.0;
  float aa = 0.75 / uDpr + 0.25;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 base = (cell + vec2(float(i), float(j)) + 0.5) * uSpacing;
      vec2 off = vec2(0.0);
      float lit = 0.0;
      // Cursor: push away (or pull in) and light up.
      vec2 dm = base - uMouse.xy;
      float dmLen = length(dm);
      float e = smoothstep(uRadius, 0.0, dmLen) * uMouse.z;
      off += dm / max(dmLen, 1e-3) * uPush * e;
      lit = max(lit, e);
      // Shockwaves from clicks: a ring travelling outwards that shoves dots and lights them.
      for (int k = 0; k < ${MAX_RIPPLES}; k++) {
        vec4 r = uRipples[k];
        if (r.w < 0.5) continue;
        vec2 dr = base - r.xy;
        float dl = length(dr);
        float front = r.z * 650.0;
        float life = 1.0 - clamp(r.z / 1.6, 0.0, 1.0);
        float wave = exp(-pow((dl - front) / 38.0, 2.0)) * life;
        off += dr / max(dl, 1e-3) * wave * 12.0;
        lit = max(lit, wave);
      }
      float rad = uSize * (1.0 + (uGrow - 1.0) * lit);
      float d = length(px - (base + off));
      float a = smoothstep(rad + aa, rad - aa, d);
      vec3 c = mix(uColor, uActive, clamp(lit * 1.2, 0.0, 1.0));
      // Lit dots get a soft halo.
      float halo = exp(-d / (rad * 2.2)) * lit * 0.35;
      col += c * (a + halo) * (1.0 - alpha);
      alpha = max(alpha, a);
    }
  }
  float outA = clamp(max(alpha, max(col.r, max(col.g, col.b))), 0.0, 1.0);
  o = vec4(min(col, vec3(outA)), outA);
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

export default function DotGrid({
  className = "",
  spacing = 26,
  size = 1.6,
  color = "#3f3f46",
  activeColor = "#a78bfa",
  radius = 150,
  push = 14,
  grow = 2,
  ripple = true,
}: DotGridProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "display:block;width:100%;height:100%";
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    let prog: WebGLProgram;
    try {
      prog = createProgram(gl, VERT, FRAG);
    } catch (err) {
      console.warn("[DotGrid]", err);
      return;
    }
    mount.appendChild(canvas);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.useProgram(prog);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    gl.uniform1f(u("uSpacing"), spacing);
    gl.uniform1f(u("uSize"), size);
    gl.uniform3fv(u("uColor"), hexToRgb(color));
    gl.uniform3fv(u("uActive"), hexToRgb(activeColor));
    gl.uniform1f(u("uRadius"), radius);
    gl.uniform1f(u("uPush"), push);
    gl.uniform1f(u("uGrow"), grow);
    const uMouse = u("uMouse");
    const uRipples = u("uRipples[0]");

    const mouse = { x: -1e4, y: -1e4, s: 0, target: 0, tx: -1e4, ty: -1e4 };
    const ripples: { x: number; y: number; age: number }[] = [];
    const rippleData = new Float32Array(MAX_RIPPLES * 4);
    const draw = () => {
      rippleData.fill(0);
      ripples.forEach((r, i) => rippleData.set([r.x, r.y, r.age, 1], i * 4));
      gl.uniform4fv(uRipples, rippleData);
      gl.uniform3f(uMouse, mouse.x, mouse.y, mouse.s);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(mount.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(mount.clientHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u("uRes"), canvas.width, canvas.height);
      gl.uniform1f(u("uDpr"), dpr);
      draw();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let running = false;
    let visible = true;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const f = Math.min(1, dt * 12);
      mouse.x += (mouse.tx - mouse.x) * f;
      mouse.y += (mouse.ty - mouse.y) * f;
      mouse.s += (mouse.target - mouse.s) * Math.min(1, dt * 6);
      for (const r of ripples) r.age += dt;
      while (ripples.length && ripples[0].age > 1.6) ripples.shift();
      draw();
      // Sleep when nothing is moving; the grid itself is static.
      const busy = ripples.length > 0 || Math.abs(mouse.target - mouse.s) > 0.002 || mouse.target > 0;
      if (busy) raf = requestAnimationFrame(tick);
      else running = false;
    };
    const wake = () => {
      if (running || !visible || reduced) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const inside = x > -radius && y > -radius && x < r.width + radius && y < r.height + radius;
      if (inside && mouse.target === 0) {
        mouse.x = x;
        mouse.y = y;
      }
      mouse.tx = x;
      mouse.ty = y;
      const t = inside ? 1 : 0;
      if (t || mouse.target) {
        mouse.target = t;
        wake();
      }
    };
    const onLeave = () => {
      mouse.target = 0;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (x < 0 || y < 0 || x > r.width || y > r.height) return;
      ripples.push({ x, y, age: 0 });
      if (ripples.length > MAX_RIPPLES) ripples.shift();
      wake();
    };
    if (!reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      if (ripple) window.addEventListener("pointerdown", onDown, { passive: true });
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        running = false;
      }
    });
    io.observe(mount);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      gl.deleteBuffer(buf);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(prog);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [spacing, size, color, activeColor, radius, push, grow, ripple]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
