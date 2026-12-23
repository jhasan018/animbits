"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type InfiniteGalleryItem = {
  /** Image URL. Images from another domain must send CORS headers. */
  src: string;
  /** Alt text, read by screen readers. */
  alt: string;
};

type InfiniteGalleryProps = {
  items: InfiniteGalleryItem[];
  className?: string;
  /** Height of the gallery. The width fills the parent. */
  height?: number | string;
  /** Background (also the fog the images emerge from). */
  background?: string;
  /** Cruising speed (0 = only moves when dragged). */
  speed?: number;
  /** Distance between consecutive images. */
  spacing?: number;
  /** How far images sit from the centre line (1 = default). */
  spread?: number;
  /** Let the mouse wheel fly through the gallery while hovered (stops the page from scrolling there). */
  captureWheel?: boolean;
  /** Accessible name of the gallery. */
  label?: string;
};

const VERT = /* glsl */ `
varying vec2 vUv;
varying float vDepth;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uCover;
uniform float uLoaded;
uniform vec3 uBg;
uniform float uFar;
uniform float uSpeed;
varying vec2 vUv;
varying float vDepth;
void main() {
  vec2 uv = (vUv - 0.5) * uCover + 0.5;
  // A touch of RGB split that grows with flight speed.
  float s = clamp(abs(uSpeed), 0.0, 3.0) * 0.004;
  vec3 tex = vec3(texture2D(uMap, uv + vec2(s, 0.0)).r, texture2D(uMap, uv).g, texture2D(uMap, uv - vec2(s, 0.0)).b);
  vec3 col = mix(vec3(0.15), tex, uLoaded);
  // Emerge from the fog in the distance, fade out right before passing the camera.
  float fog = smoothstep(uFar * 0.45, uFar, vDepth);
  float nearFade = smoothstep(0.6, 3.0, vDepth);
  gl_FragColor = vec4(mix(col, uBg, fog), nearFade);
  #include <colorspace_fragment>
}`;

export default function InfiniteGallery({
  items,
  className = "",
  height = "100vh",
  background = "#050507",
  speed = 1,
  spacing = 3,
  spread = 1,
  captureWheel = false,
  label = "Image gallery",
}: InfiniteGalleryProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = items.map((i) => i.src).join("|");

  useEffect(() => {
    const mount = mountRef.current;
    const list = key ? key.split("|") : [];
    if (!mount || list.length === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    renderer.domElement.setAttribute("aria-hidden", "true");
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const bg = new THREE.Color(background);
    scene.background = bg;
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 200);

    // Repeat short lists so the tunnel is never sparse.
    const slots = Math.max(list.length, 14);
    const total = slots * spacing;
    const geometry = new THREE.PlaneGeometry(1, 1);
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const textures = new Map<string, THREE.Texture>();
    const meshes: THREE.Mesh[] = [];
    for (let i = 0; i < slots; i++) {
      const src = list[i % list.length];
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uMap: { value: null as THREE.Texture | null },
          uCover: { value: new THREE.Vector2(1, 1) },
          uLoaded: { value: 0 },
          uBg: { value: bg },
          uFar: { value: Math.min(total * 0.9, 40) },
          uSpeed: { value: 0 },
        },
      });
      const mesh = new THREE.Mesh(geometry, material);
      // Golden-angle spiral around the flight path: even coverage, never a straight line.
      const a = i * 2.39996;
      mesh.userData = { angle: a, src };
      meshes.push(mesh);
      scene.add(mesh);
    }
    const applyTexture = (src: string, tex: THREE.Texture) => {
      const img = tex.image as HTMLImageElement;
      const ia = img.width / img.height;
      for (const m of meshes) {
        if (m.userData.src !== src) continue;
        const mat = m.material as THREE.ShaderMaterial;
        mat.uniforms.uMap.value = tex;
        mat.uniforms.uLoaded.value = 1;
        m.userData.aspect = ia;
      }
      layout();
    };
    for (const src of new Set(list)) {
      loader.load(src, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        textures.set(src, tex);
        applyTexture(src, tex);
        if (!running) draw();
      });
    }

    let aspect = 1;
    const layout = () => {
      const h = 3;
      for (const m of meshes) {
        const ia = (m.userData.aspect as number) || 4 / 3;
        const w = h * Math.min(1.6, Math.max(0.7, ia));
        m.scale.set(w, h, 1);
        const mat = m.material as THREE.ShaderMaterial;
        const pa = w / h;
        mat.uniforms.uCover.value.set(pa > ia ? 1 : pa / ia, pa > ia ? ia / pa : 1);
        const rx = 4.2 * spread * Math.max(0.8, Math.min(1.6, aspect));
        const ry = 2.6 * spread;
        m.position.x = Math.cos(m.userData.angle) * rx;
        m.position.y = Math.sin(m.userData.angle) * ry;
        // Lean each picture slightly toward the flight path.
        m.rotation.y = -Math.cos(m.userData.angle) * 0.25;
        m.rotation.x = Math.sin(m.userData.angle) * 0.18;
      }
    };
    const resize = () => {
      const w = mount.clientWidth || 1;
      const hh = mount.clientHeight || 1;
      renderer.setSize(w, hh, false);
      aspect = w / hh;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      layout();
    };

    let travel = 0;
    let vel = 0;
    let push = 0;
    const mouse = { x: 0, y: 0 };
    const draw = () => {
      meshes.forEach((m, i) => {
        // Distance ahead of the camera, wrapped so the tunnel never ends.
        const d = ((((i * spacing - travel) % total) + total) % total) + 1;
        m.position.z = -d;
        (m.material as THREE.ShaderMaterial).uniforms.uSpeed.value = vel;
      });
      camera.position.x += (mouse.x * 0.8 - camera.position.x) * 0.05;
      camera.position.y += (-mouse.y * 0.5 - camera.position.y) * 0.05;
      camera.lookAt(0, 0, -20);
      renderer.render(scene, camera);
    };

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(mount);
    resize();
    draw();

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      mount.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const r = mount.getBoundingClientRect();
      mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (dragging) {
        // Drag up (or left) to fly forward.
        push += ((lastY - e.clientY) + (lastX - e.clientX) * 0.5) * 0.03;
        lastX = e.clientX;
        lastY = e.clientY;
      }
      wake();
    };
    const onUp = () => (dragging = false);
    const onWheel = (e: WheelEvent) => {
      if (!captureWheel) return;
      e.preventDefault();
      push += e.deltaY * 0.01;
      wake();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp" || e.key === "ArrowRight") push += spacing * 0.5;
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") push -= spacing * 0.5;
      else return;
      e.preventDefault();
      wake();
    };
    mount.addEventListener("pointerdown", onDown);
    mount.addEventListener("pointermove", onMove);
    mount.addEventListener("pointerup", onUp);
    mount.addEventListener("pointercancel", onUp);
    mount.addEventListener("wheel", onWheel, { passive: false });
    mount.addEventListener("keydown", onKey);

    let raf = 0;
    let running = false;
    let visible = true;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      // Drag/wheel "push" is spent gradually, which gives the flight its glide.
      const spend = push * Math.min(1, dt * 5);
      push -= spend;
      const cruise = reduced ? 0 : speed * 1.6 * dt;
      const moved = cruise + spend;
      travel += moved;
      vel += (moved / Math.max(dt, 1e-3) - vel) * 0.1;
      draw();
      if (!reduced || Math.abs(push) > 1e-3 || dragging) raf = requestAnimationFrame(tick);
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
    io.observe(mount);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mount.removeEventListener("pointerdown", onDown);
      mount.removeEventListener("pointermove", onMove);
      mount.removeEventListener("pointerup", onUp);
      mount.removeEventListener("pointercancel", onUp);
      mount.removeEventListener("wheel", onWheel);
      mount.removeEventListener("keydown", onKey);
      textures.forEach((t) => t.dispose());
      meshes.forEach((m) => (m.material as THREE.ShaderMaterial).dispose());
      geometry.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [key, background, speed, spacing, spread, captureWheel]);

  return (
    <div
      ref={mountRef}
      className={className}
      role="region"
      aria-roledescription="carousel"
      aria-label={`${label}. Drag or use the arrow keys to fly through.`}
      tabIndex={0}
      style={{ position: "relative", width: "100%", height, overflow: "hidden", cursor: "grab", touchAction: "pan-x pan-y" }}
    >
      <ul style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", margin: -1, padding: 0 }}>
        {items.map((item, i) => (
          <li key={i}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt={item.alt} loading="lazy" />
          </li>
        ))}
      </ul>
    </div>
  );
}
