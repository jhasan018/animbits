"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

type GalaxyProps = {
  className?: string;
  /** Number of stars. 100k+ looks dense; lower it for weak devices. */
  count?: number;
  /** Number of spiral arms. */
  arms?: number;
  /** How tightly the arms wind. */
  spin?: number;
  /** How scattered stars are around the arms (0 = razor-thin arms). */
  randomness?: number;
  /** Color at the core. */
  innerColor?: string;
  /** Color at the rim. */
  outerColor?: string;
  /** Background color. */
  background?: string;
  /** Rotation speed (1 = default). */
  speed?: number;
  /** Star size. */
  size?: number;
  /** Glow strength. */
  bloom?: number;
  /** Tilt the galaxy toward the cursor (0 = off). */
  mouseInfluence?: number;
};

const VERT = /* glsl */ `
attribute float aRadius;
attribute float aAngle;
attribute vec3 aOffset;
attribute float aSeed;
uniform float uTime;
uniform float uSize;
uniform float uPixelRatio;
uniform vec3 uInner;
uniform vec3 uOuter;
varying vec3 vColor;
void main() {
  // Inner stars orbit faster than outer ones (differential rotation), all on the GPU.
  float angle = aAngle + uTime * 0.35 / (0.35 + aRadius);
  vec3 p = vec3(cos(angle) * aRadius, 0.0, sin(angle) * aRadius) + aOffset;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPixelRatio * (0.5 + aSeed) * (12.0 / -mv.z);
  float t = smoothstep(0.0, 1.0, aRadius / 5.0);
  // Dim per star: 100k+ stars add up, and the core should glow, not clip to white.
  vColor = mix(uInner, uOuter, t) * (0.25 + 0.3 * aSeed);
}`;

const FRAG = /* glsl */ `
varying vec3 vColor;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = pow(max(0.0, 1.0 - d * 2.0), 2.5);
  gl_FragColor = vec4(vColor * a, 1.0);
}`;

export default function Galaxy({
  className = "",
  count = 120000,
  arms = 4,
  spin = 1,
  randomness = 0.35,
  innerColor = "#ffa25a",
  outerColor = "#4a6bff",
  background = "#03020a",
  speed = 1,
  size = 1,
  bloom = 1,
  mouseInfluence = 1,
}: GalaxyProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // scene.background (not setClearColor): with post-processing, the clear color gets color-converted twice.
    scene.background = new THREE.Color(background);
    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
    camera.position.set(0, 4.2, 7.2);
    camera.lookAt(0, 0, 0);

    // Build the disc: each star gets a radius, an arm angle plus a twist, and a random offset.
    const n = Math.max(1000, Math.round(count));
    const R = 5;
    const radius = new Float32Array(n);
    const angle = new Float32Array(n);
    const offset = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    const armCount = Math.max(1, Math.round(arms));
    for (let i = 0; i < n; i++) {
      const r = Math.pow(Math.random(), 1.6) * R;
      const arm = ((i % armCount) / armCount) * Math.PI * 2;
      radius[i] = r;
      angle[i] = arm + r * 0.9 * spin;
      // Scatter shrinks toward the rim and is pulled in tighter with a power curve.
      const spread = randomness * (0.25 + r * 0.25);
      const rnd = () => Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * spread;
      offset[i * 3] = rnd();
      offset[i * 3 + 1] = rnd() * 0.35 * (1.2 - r / R);
      offset[i * 3 + 2] = rnd();
      seed[i] = Math.random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geometry.setAttribute("aRadius", new THREE.BufferAttribute(radius, 1));
    geometry.setAttribute("aAngle", new THREE.BufferAttribute(angle, 1));
    geometry.setAttribute("aOffset", new THREE.BufferAttribute(offset, 3));
    geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), R + 1);

    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: 2.2 * size },
        uPixelRatio: { value: renderer.getPixelRatio() },
        uInner: { value: new THREE.Color(innerColor) },
        uOuter: { value: new THREE.Color(outerColor) },
      },
    });
    const galaxy = new THREE.Points(geometry, material);
    const tilt = new THREE.Group();
    tilt.add(galaxy);
    scene.add(tilt);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6 * bloom, 0.35, 0.35);
    composer.addPass(bloomPass);
    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      camera.aspect = w / h;
      // Keep the whole disc in frame on narrow screens.
      camera.position.setLength(w / h < 1 ? 10 / Math.max(0.55, w / h) : 10);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const mouse = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && mouseInfluence > 0) window.addEventListener("pointermove", onMove, { passive: true });

    let elapsed = 3;
    const render = () => {
      material.uniforms.uTime.value = elapsed * speed;
      tilt.rotation.x += (mouse.y * 0.25 * mouseInfluence - tilt.rotation.x) * 0.04;
      tilt.rotation.z += (-mouse.x * 0.25 * mouseInfluence - tilt.rotation.z) * 0.04;
      composer.render();
    };

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      elapsed += last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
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
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [count, arms, spin, randomness, innerColor, outerColor, background, speed, size, bloom, mouseInfluence]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
