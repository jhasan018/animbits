"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type GridDistortionProps = {
  className?: string;
  /** Grid line color. */
  color?: string;
  /** Background and fog color. */
  background?: string;
  /** Height of the ambient ripples (0 = flat floor). */
  amplitude?: number;
  /** Ripple animation speed (1 = default). */
  speed?: number;
  /** How fast the floor slides toward the viewer (0 = still). */
  scroll?: number;
  /** Size of one grid cell, in world units (smaller = denser grid). */
  cellSize?: number;
  /** Strength of the ripple the cursor makes on the floor (0 = off). */
  mouseInfluence?: number;
};

const VERT = /* glsl */ `
uniform float uTime;
uniform float uAmp;
uniform vec3 uMouse; // x, z on the floor, strength
varying vec2 vWorld;
varying float vDepth;
varying float vHeight;

float ripple(vec2 p, vec2 c, float freq, float spd, float decay) {
  float d = distance(p, c);
  return sin(d * freq - uTime * spd) * exp(-d * decay);
}

void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec2 p = w.xz;
  float h = 0.55 * ripple(p, vec2(-9.0, -16.0), 0.9, 1.6, 0.05)
          + 0.45 * ripple(p, vec2(11.0, -26.0), 0.7, 1.2, 0.04)
          + 0.25 * sin(p.x * 0.35 + uTime * 0.8) * sin(p.y * 0.3 - uTime * 0.6);
  h *= uAmp;
  float md = distance(p, uMouse.xy);
  h += uMouse.z * 0.8 * sin(md * 2.2 - uTime * 6.0) * exp(-md * 0.35);
  w.y += h;
  vWorld = p;
  vHeight = h;
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uBg;
uniform float uCell;
uniform float uOffset;
varying vec2 vWorld;
varying float vDepth;
varying float vHeight;

void main() {
  vec2 g = vec2(vWorld.x, vWorld.y - uOffset) / uCell;
  // Antialiased lines: distance to the nearest grid line, measured in screen pixels.
  vec2 f = abs(fract(g - 0.5) - 0.5) / fwidth(g);
  float line = 1.0 - min(min(f.x, f.y), 1.0);
  float fog = 1.0 - smoothstep(6.0, 42.0, vDepth);
  vec3 lit = uColor * (1.0 + clamp(vHeight, -0.5, 1.0) * 0.6);
  gl_FragColor = vec4(mix(uBg, lit, line * fog), 1.0);
}`;

export default function GridDistortion({
  className = "",
  color = "#ff2bd6",
  background = "#07010f",
  amplitude = 0.6,
  speed = 1,
  scroll = 0.6,
  cellSize = 1,
  mouseInfluence = 1,
}: GridDistortionProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(background);
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 2.2, 6);
    camera.lookAt(0, 0, -10);

    const geometry = new THREE.PlaneGeometry(90, 90, 180, 180);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, 0, -34);
    const uniforms = {
      uTime: { value: 0 },
      uAmp: { value: amplitude },
      uMouse: { value: new THREE.Vector3(0, 0, 0) },
      uColor: { value: new THREE.Color(color) },
      uBg: { value: new THREE.Color(background) },
      uCell: { value: Math.max(0.05, cellSize) },
      uOffset: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    // Cursor -> point on the floor (y = 0).
    const target = { x: 0, z: 0, on: false };
    const ndc = new THREE.Vector3();
    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      target.on = x >= 0 && x <= 1 && y >= 0 && y <= 1;
      if (!target.on) return;
      ndc.set(x * 2 - 1, -(y * 2 - 1), 0.5).unproject(camera).sub(camera.position).normalize();
      if (ndc.y >= -0.001) {
        target.on = false; // pointing at the sky
        return;
      }
      const t = -camera.position.y / ndc.y;
      target.x = camera.position.x + ndc.x * t;
      target.z = camera.position.z + ndc.z * t;
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && mouseInfluence > 0) window.addEventListener("pointermove", onMove, { passive: true });

    let elapsed = 4;
    const render = () => {
      uniforms.uTime.value = elapsed * speed;
      uniforms.uOffset.value = (elapsed * scroll) % (Math.max(0.05, cellSize) * 1000);
      renderer.render(scene, camera);
    };

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      const m = uniforms.uMouse.value;
      m.x += (target.x - m.x) * Math.min(1, dt * 8);
      m.y += (target.z - m.y) * Math.min(1, dt * 8);
      m.z += ((target.on ? mouseInfluence : 0) - m.z) * Math.min(1, dt * 3);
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
    if (reduced) render();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [color, background, amplitude, speed, scroll, cellSize, mouseInfluence]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
