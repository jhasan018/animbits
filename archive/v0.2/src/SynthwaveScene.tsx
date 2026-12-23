"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";

type SynthwaveSceneProps = {
  className?: string;
  /** Sun gradient, top to bottom. */
  sunColors?: [string, string];
  /** Grid line color. */
  gridColor?: string;
  /** Sky gradient, horizon to top. */
  skyColors?: [string, string];
  /** Driving speed (0 = parked). */
  speed?: number;
  /** Height of the mountains on both sides (0 = flat). */
  mountainHeight?: number;
  /** Glow strength. */
  bloom?: number;
  /** How much the view sways toward the cursor (0 = off). */
  mouseInfluence?: number;
};

const NOISE = /* glsl */ `
float h21(vec2 p) { p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y);
}
float ridge(vec2 p) {
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 4; i++) { v += a * (1.0 - abs(vnoise(p) * 2.0 - 1.0)); p *= 2.1; a *= 0.5; }
  return v;
}`;

const TERRAIN_VERT = /* glsl */ `
uniform float uOffset;
uniform float uHeight;
varying vec2 vGrid;
varying float vDepth;
varying float vH;
${NOISE}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float side = smoothstep(3.0, 9.0, abs(w.x));          // flat road in the middle, mountains on the sides
  float z = w.z - uOffset;
  float h = pow(ridge(vec2(w.x * 0.09, z * 0.09)), 2.2) * uHeight * side * (0.6 + 0.4 * smoothstep(8.0, 24.0, abs(w.x)));
  w.y += h;
  vH = h / max(uHeight, 0.001);
  vGrid = vec2(w.x, z);
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const TERRAIN_FRAG = /* glsl */ `
uniform vec3 uGrid;
uniform vec3 uFloor;
uniform vec3 uFog;
varying vec2 vGrid;
varying float vDepth;
varying float vH;
void main() {
  vec2 g = vGrid / 1.5;
  vec2 f = abs(fract(g - 0.5) - 0.5) / fwidth(g);
  float line = 1.0 - min(min(f.x, f.y), 1.0);
  vec3 col = mix(uFloor, uFloor * 2.0 + vec3(0.03, 0.0, 0.06), vH);
  col = mix(col, uGrid * (1.1 + 0.6 * vH), line);
  float fog = smoothstep(25.0, 110.0, vDepth);
  gl_FragColor = vec4(mix(col, uFog, fog), 1.0);
}`;

const SUN_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const SUN_FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uBottom;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  if (r > 1.0) discard;
  // Classic retro sun: horizontal gaps that get thicker toward the bottom and slide down.
  float y = vUv.y;
  float band = fract(y * 14.0 + uTime * 0.25);
  float gap = smoothstep(0.55, 0.0, y) * 0.75;
  if (y < 0.55 && band < gap) discard;
  vec3 col = mix(uBottom, uTop, smoothstep(0.0, 1.0, y));
  float edge = smoothstep(1.0, 0.96, r);
  gl_FragColor = vec4(col * 1.15 * edge, 1.0);
}`;

const SKY_FRAG = /* glsl */ `
uniform vec3 uHorizon;
uniform vec3 uTop;
varying vec2 vUv;
void main() {
  vec3 col = mix(uHorizon, uTop, pow(smoothstep(0.0, 1.0, vUv.y), 0.8));
  gl_FragColor = vec4(col, 1.0);
}`;

export default function SynthwaveScene({
  className = "",
  sunColors = ["#ffe66d", "#ff2d95"],
  gridColor = "#ff3df2",
  skyColors = ["#3a0d5c", "#06010f"],
  speed = 1,
  mountainHeight = 9,
  bloom = 1,
  mouseInfluence = 1,
}: SynthwaveSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [sunTop, sunBottom] = sunColors;
  const [skyHorizon, skyTop] = skyColors;

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
    camera.position.set(0, 2.4, 8);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

    // Sky backdrop.
    const skyMat = track(
      new THREE.ShaderMaterial({
        vertexShader: SUN_VERT,
        fragmentShader: SKY_FRAG,
        uniforms: { uHorizon: { value: new THREE.Color(skyHorizon) }, uTop: { value: new THREE.Color(skyTop) } },
        depthWrite: false,
      }),
    );
    const sky = new THREE.Mesh(track(new THREE.PlaneGeometry(600, 160)), skyMat);
    sky.position.set(0, 70, -200);
    scene.add(sky);

    // Stars.
    const starGeo = track(new THREE.BufferGeometry());
    const starPos = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 500;
      starPos[i * 3 + 1] = 12 + Math.random() * 120;
      starPos[i * 3 + 2] = -190;
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(starGeo, track(new THREE.PointsMaterial({ color: 0xffffff, size: 0.7, sizeAttenuation: true, transparent: true, opacity: 0.8 })));
    scene.add(stars);

    // Sun.
    const sunMat = track(
      new THREE.ShaderMaterial({
        vertexShader: SUN_VERT,
        fragmentShader: SUN_FRAG,
        uniforms: { uTop: { value: new THREE.Color(sunTop) }, uBottom: { value: new THREE.Color(sunBottom) }, uTime: { value: 0 } },
      }),
    );
    const sun = new THREE.Mesh(track(new THREE.PlaneGeometry(70, 70)), sunMat);
    sun.position.set(0, 16, -180);
    scene.add(sun);

    // Terrain: a road of grid with mountains rising on both sides.
    const terrainGeo = track(new THREE.PlaneGeometry(120, 200, 160, 260));
    terrainGeo.rotateX(-Math.PI / 2);
    terrainGeo.translate(0, 0, -90);
    const fogColor = new THREE.Color(skyHorizon);
    const terrainMat = track(
      new THREE.ShaderMaterial({
        vertexShader: TERRAIN_VERT,
        fragmentShader: TERRAIN_FRAG,
        uniforms: {
          uOffset: { value: 0 },
          uHeight: { value: mountainHeight },
          uGrid: { value: new THREE.Color(gridColor) },
          uFloor: { value: new THREE.Color("#0b0218") },
          uFog: { value: fogColor },
        },
      }),
    );
    scene.add(new THREE.Mesh(terrainGeo, terrainMat));

    // Glow.
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75 * bloom, 0.35, 0.6);
    composer.addPass(bloomPass);
    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h);
      composer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && mouseInfluence > 0) window.addEventListener("pointermove", onMove, { passive: true });

    let elapsed = 0;
    const render = () => {
      terrainMat.uniforms.uOffset.value = -elapsed * 6 * speed;
      sunMat.uniforms.uTime.value = elapsed;
      mouse.sx += (mouse.x - mouse.sx) * 0.04;
      mouse.sy += (mouse.y - mouse.sy) * 0.04;
      camera.position.x = mouse.sx * 1.6 * mouseInfluence;
      camera.position.y = 2.4 - mouse.sy * 0.6 * mouseInfluence;
      camera.lookAt(mouse.sx * 3 * mouseInfluence, 3.2, -40);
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
      disposables.forEach((d) => d.dispose());
      bloomPass.dispose();
      outputPass.dispose();
      composer.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [sunTop, sunBottom, gridColor, skyHorizon, skyTop, speed, mountainHeight, bloom, mouseInfluence]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}
    />
  );
}
