"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export type GalleryItem = {
  /** Image URL. Images from another domain must send CORS headers. */
  src: string;
  /** Alt text, read by screen readers. */
  alt: string;
};

type CircularGalleryProps = {
  items: GalleryItem[];
  className?: string;
  /** Height of the gallery. The width fills the parent. */
  height?: number | string;
  /** How strongly the strip curves (0 = flat row). */
  bend?: number;
  /** Space between images, as a fraction of an image's width. */
  gap?: number;
  /** Corner rounding of each image (0–0.5). */
  radius?: number;
  /** Slow drift while nobody is dragging (0 = still). Negative drifts the other way. */
  autoScroll?: number;
  /** Accessible name of the gallery. */
  label?: string;
};

const VERT = /* glsl */ `
uniform float uBend;
uniform float uVelocity;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  // Bend the strip into an arch: the further from the centre, the lower and further back.
  w.y -= w.x * w.x * 0.012 * uBend;
  w.z -= w.x * w.x * 0.02 * uBend;
  // Images flex like paper while the strip is moving.
  w.z += sin(uv.x * 3.14159) * uVelocity * 0.6;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uCover;
uniform float uRadius;
uniform float uPlaneAspect;
uniform float uLoaded;
varying vec2 vUv;
void main() {
  // Rounded corners.
  vec2 p = (vUv - 0.5) * vec2(uPlaneAspect, 1.0);
  vec2 b = vec2(uPlaneAspect, 1.0) * 0.5 - uRadius;
  float d = length(max(abs(p) - b, 0.0)) - uRadius;
  float a = 1.0 - smoothstep(-0.003, 0.003, d);
  if (a <= 0.0) discard;
  vec2 uv = (vUv - 0.5) * uCover + 0.5;
  vec3 col = mix(vec3(0.12), texture2D(uMap, uv).rgb, uLoaded);
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}`;

export default function CircularGallery({
  items,
  className = "",
  height = 480,
  bend = 1,
  gap = 0.12,
  radius = 0.05,
  autoScroll = 0.25,
  label = "Image gallery",
}: CircularGalleryProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const key = items.map((i) => i.src).join("|");

  useEffect(() => {
    const mount = mountRef.current;
    const list = key ? key.split("|") : [];
    if (!mount || list.length === 0) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    renderer.domElement.setAttribute("aria-hidden", "true");
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.z = 20;

    const geometry = new THREE.PlaneGeometry(1, 1, 40, 20);
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin("anonymous");
    const meshes = list.map((src) => {
      const material = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        uniforms: {
          uMap: { value: null as THREE.Texture | null },
          uCover: { value: new THREE.Vector2(1, 1) },
          uRadius: { value: radius },
          uPlaneAspect: { value: 1 },
          uBend: { value: bend },
          uVelocity: { value: 0 },
          uLoaded: { value: 0 },
        },
      });
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);
      loader.load(src, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        material.uniforms.uMap.value = tex;
        material.uniforms.uLoaded.value = 1;
        mesh.userData.aspect = tex.image.width / tex.image.height;
        layout();
        if (reduced || !running) renderer.render(scene, camera);
      });
      return mesh;
    });

    // Sizes in world units at z = 0.
    let viewW = 1;
    let viewH = 1;
    let itemW = 1;
    let itemH = 1;
    let step = 1;
    const layout = () => {
      itemH = viewH * 0.62;
      itemW = itemH * 0.75;
      step = itemW * (1 + gap);
      for (const m of meshes) {
        m.scale.set(itemW, itemH, 1);
        const mat = m.material as THREE.ShaderMaterial;
        const pa = itemW / itemH;
        const ia = (m.userData.aspect as number) || pa;
        mat.uniforms.uPlaneAspect.value = pa;
        mat.uniforms.uRadius.value = Math.min(0.5, radius);
        // object-fit: cover
        mat.uniforms.uCover.value.set(pa > ia ? 1 : pa / ia, pa > ia ? ia / pa : 1);
      }
    };
    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      viewW = viewH * camera.aspect;
      layout();
    };

    // Scroll state, in "items" (1 = one image).
    let current = 0;
    let target = 0;
    let velocity = 0;
    const place = () => {
      const total = step * meshes.length;
      meshes.forEach((m, i) => {
        // Wrap around so the strip is endless.
        let x = i * step - current * step;
        x = ((((x + total / 2) % total) + total) % total) - total / 2;
        m.position.x = x;
        (m.material as THREE.ShaderMaterial).uniforms.uVelocity.value = velocity;
        // Hide the image that is jumping from one end to the other.
        m.visible = Math.abs(x) < viewW / 2 + itemW * 2 || meshes.length * step < viewW + itemW * 2;
      });
    };

    const ro = new ResizeObserver(() => {
      resize();
      place();
      renderer.render(scene, camera);
    });
    ro.observe(mount);
    resize();
    place();
    renderer.render(scene, camera);

    // Input: drag (mouse/touch), wheel, keyboard.
    let dragging = false;
    let lastX = 0;
    let idleFor = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      mount.setPointerCapture(e.pointerId);
      wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      target -= (dx / mount.clientWidth) * (viewW / step) * 1.2;
      idleFor = 0;
      wake();
    };
    const onUp = () => {
      dragging = false;
      target = Math.round(target); // settle on an image
      wake();
    };
    const onWheel = (e: WheelEvent) => {
      // Only take over horizontal wheel/trackpad swipes; vertical scrolling still scrolls the page.
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      target += e.deltaX * 0.004;
      idleFor = 0;
      wake();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") target = Math.round(target) + 1;
      else if (e.key === "ArrowLeft") target = Math.round(target) - 1;
      else return;
      e.preventDefault();
      idleFor = 0;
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
      idleFor += dt;
      if (!dragging && !reduced && autoScroll !== 0 && idleFor > 2) target += autoScroll * dt;
      const prev = current;
      current += (target - current) * (reduced ? 1 : Math.min(1, dt * 7));
      velocity += ((current - prev) / Math.max(dt, 1e-3) * 0.15 - velocity) * 0.2;
      place();
      renderer.render(scene, camera);
      const moving = Math.abs(target - current) > 1e-4 || Math.abs(velocity) > 1e-3;
      if (moving || dragging || (!reduced && autoScroll !== 0)) raf = requestAnimationFrame(tick);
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
      for (const m of meshes) {
        const mat = m.material as THREE.ShaderMaterial;
        (mat.uniforms.uMap.value as THREE.Texture | null)?.dispose();
        mat.dispose();
      }
      geometry.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [key, bend, gap, radius, autoScroll]);

  return (
    <div
      ref={mountRef}
      className={className}
      role="region"
      aria-roledescription="carousel"
      aria-label={`${label}. Drag or use the arrow keys to browse.`}
      tabIndex={0}
      style={{ position: "relative", width: "100%", height, cursor: "grab", touchAction: "pan-y", outlineOffset: 4 }}
    >
      {/* The images, for screen readers and search engines (the canvas is decorative). */}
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
