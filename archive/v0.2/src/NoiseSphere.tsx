"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

type NoiseSphereProps = {
  className?: string;
  /** Color in the valleys. */
  colorA?: string;
  /** Color on the peaks and the glowing rim. */
  colorB?: string;
  /** Background color. */
  background?: string;
  /** How lumpy the surface gets (0 = perfect sphere). */
  distortion?: number;
  /** Size of the lumps (higher = smaller, busier). */
  frequency?: number;
  /** Morph speed (1 = default). */
  speed?: number;
  /** Glow strength. */
  bloom?: number;
  /** Draw as a glowing wireframe instead of a solid. */
  wireframe?: boolean;
  /** The surface gets more agitated as the cursor comes close. */
  mouseReact?: boolean;
};

const NOISE = /* glsl */ `
vec3 hash3(vec3 p) {
  p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}
float gnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float n000 = dot(hash3(i), f);
  float n100 = dot(hash3(i + vec3(1, 0, 0)), f - vec3(1, 0, 0));
  float n010 = dot(hash3(i + vec3(0, 1, 0)), f - vec3(0, 1, 0));
  float n110 = dot(hash3(i + vec3(1, 1, 0)), f - vec3(1, 1, 0));
  float n001 = dot(hash3(i + vec3(0, 0, 1)), f - vec3(0, 0, 1));
  float n101 = dot(hash3(i + vec3(1, 0, 1)), f - vec3(1, 0, 1));
  float n011 = dot(hash3(i + vec3(0, 1, 1)), f - vec3(0, 1, 1));
  float n111 = dot(hash3(i + vec3(1, 1, 1)), f - vec3(1, 1, 1));
  return mix(mix(mix(n000, n100, u.x), mix(n010, n110, u.x), u.y), mix(mix(n001, n101, u.x), mix(n011, n111, u.x), u.y), u.z);
}`;

const VERT = /* glsl */ `
uniform float uTime;
uniform float uDistort;
uniform float uFreq;
varying vec3 vNormal;
varying vec3 vView;
varying float vDisp;
${NOISE}
float disp(vec3 p) {
  vec3 q = p * uFreq + vec3(0.0, uTime * 0.35, uTime * 0.2);
  // Domain warp: noise fed by noise gives the slow, oozing look.
  q += 0.6 * vec3(gnoise(q + 3.1), gnoise(q + 7.7), gnoise(q + 1.3));
  return gnoise(q) * uDistort;
}
vec3 displaced(vec3 p) { return p * (1.0 + disp(normalize(p))); }
void main() {
  vec3 p = position;
  vec3 n = normalize(normal);
  // Rebuild the normal from two nearby displaced points so lighting follows the bumps.
  vec3 t = normalize(cross(n, abs(n.y) > 0.9 ? vec3(1, 0, 0) : vec3(0, 1, 0)));
  vec3 b = cross(n, t);
  float e = 0.01;
  vec3 dp = displaced(p);
  vec3 dt = displaced(p + t * e) - dp;
  vec3 db = displaced(p + b * e) - dp;
  vec3 nn = normalize(cross(dt, db));
  if (dot(nn, n) < 0.0) nn = -nn;
  vDisp = disp(normalize(p)) / max(uDistort, 0.001);
  vec4 mv = modelViewMatrix * vec4(dp, 1.0);
  vNormal = normalize(normalMatrix * nn);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform vec3 uA;
uniform vec3 uB;
varying vec3 vNormal;
varying vec3 vView;
varying float vDisp;
void main() {
  vec3 n = normalize(vNormal);
  float fres = pow(1.0 - max(dot(n, vView), 0.0), 2.5);
  float light = max(dot(n, normalize(vec3(-0.5, 0.8, 0.6))), 0.0);
  vec3 col = mix(uA, uB, smoothstep(-0.2, 0.9, vDisp));
  col = col * (0.2 + 0.8 * light) + uB * fres * 1.3;   // rim glow feeds the bloom
  gl_FragColor = vec4(col, 1.0);
}`;

export default function NoiseSphere({
  className = "",
  colorA = "#1b0b52",
  colorB = "#ff4fd8",
  background = "#05030c",
  distortion = 0.35,
  frequency = 1.6,
  speed = 1,
  bloom = 1,
  wireframe = false,
  mouseReact = true,
}: NoiseSphereProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    // scene.background (not setClearColor): with post-processing, the clear color gets color-converted twice.
    scene.background = new THREE.Color(background);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 50);
    camera.position.set(0, 0, 5);

    const geometry = new THREE.IcosahedronGeometry(1.2, wireframe ? 24 : 96);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      wireframe,
      uniforms: {
        uTime: { value: 0 },
        uDistort: { value: distortion },
        uFreq: { value: frequency },
        uA: { value: new THREE.Color(colorA) },
        uB: { value: new THREE.Color(colorB) },
      },
    });
    const sphere = new THREE.Mesh(geometry, material);
    scene.add(sphere);

    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.6 * bloom, 0.35, 0.5);
    composer.addPass(bloomPass);
    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      camera.aspect = w / h;
      // Fit the sphere to the shorter side.
      camera.position.z = w / h < 1 ? 5 / (w / h) : 5;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const mouse = { x: 0, y: 0, near: 0, target: 0 };
    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
      mouse.x = nx;
      mouse.y = ny;
      mouse.target = Math.max(0, 1 - Math.hypot(nx, ny) / 1.1);
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && mouseReact) window.addEventListener("pointermove", onMove, { passive: true });

    let elapsed = 2;
    const render = (dt: number) => {
      mouse.near += (mouse.target - mouse.near) * Math.min(1, dt * 3);
      // Closer cursor = faster, lumpier surface.
      material.uniforms.uTime.value += dt * speed * (1 + mouse.near * 2.5);
      material.uniforms.uDistort.value = distortion * (1 + mouse.near * 0.8);
      sphere.rotation.y += dt * 0.12 * speed;
      sphere.rotation.x += (mouse.y * 0.3 - sphere.rotation.x) * Math.min(1, dt * 2);
      composer.render();
    };

    let raf = 0;
    let running = false;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      elapsed += dt;
      render(dt);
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
    if (reduced) {
      material.uniforms.uTime.value = elapsed;
      render(0);
    }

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
  }, [colorA, colorB, background, distortion, frequency, speed, bloom, wireframe, mouseReact]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
