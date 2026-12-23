"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type Tunnel3DProps = {
  className?: string;
  /** Wireframe color. */
  color?: string;
  /** Background and fog color. */
  background?: string;
  /** Flight speed (1 = default). */
  speed?: number;
  /** Tube radius: bigger = wider tunnel. */
  tunnelRadius?: number;
  /** How much the view leans toward the mouse (0 = off). */
  mouseInfluence?: number;
};

export default function Tunnel3D({
  className = "",
  color = "#7c5cff",
  background = "#05010d",
  speed = 1,
  tunnelRadius = 2,
  mouseInfluence = 0.15,
}: Tunnel3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = "block";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(background);
    scene.fog = new THREE.Fog(background, 2, 35);

    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 100);

    // A closed, winding loop so the flight never ends.
    const pts: THREE.Vector3[] = [];
    const N = 48;
    const R = 60;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * R + Math.sin(a * 3) * 10,
          Math.cos(a * 2) * 8 + Math.sin(a * 5) * 4,
          Math.sin(a) * R + Math.cos(a * 4) * 8,
        ),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const geometry = new THREE.TubeGeometry(curve, 600, tunnelRadius, 20, true);
    const material = new THREE.MeshBasicMaterial({
      color,
      wireframe: true,
      transparent: true,
      opacity: 0.75,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const mouse = { x: 0, y: 0 };
    const lean = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove);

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

    const loopSeconds = 60 / speed;
    const render = (seconds: number) => {
      const t = (seconds / loopSeconds) % 1;
      camera.position.copy(curve.getPointAt(t));
      camera.lookAt(curve.getPointAt((t + 0.004) % 1));
      lean.x += (mouse.x - lean.x) * 0.05;
      lean.y += (mouse.y - lean.y) * 0.05;
      camera.rotateY(-lean.x * mouseInfluence);
      camera.rotateX(-lean.y * mouseInfluence);
      renderer.render(scene, camera);
    };

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    if (reduced) {
      render(0);
    } else {
      const start = performance.now();
      const tick = () => {
        render((performance.now() - start) / 1000);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      ro.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [color, background, speed, tunnelRadius, mouseInfluence]);

  return (
    <div
      ref={mountRef}
      className={className}
      aria-hidden="true"
      style={{ position: "absolute", inset: 0, overflow: "hidden" }}
    />
  );
}
