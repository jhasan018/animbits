"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type PhysicsTag = {
  label: ReactNode;
  /** Makes the tag a link. A drag never counts as a click. */
  href?: string;
  /** Background color of this tag. */
  color?: string;
  /** Text color of this tag. */
  textColor?: string;
};

type PhysicsTagsProps = {
  tags: (PhysicsTag | string)[];
  className?: string;
  style?: CSSProperties;
  /** Height of the box the tags fall into, in px or any CSS length. */
  height?: number | string;
  /** Class for every tag (font, padding, border). */
  tagClassName?: string;
  /** Default tag colors. */
  color?: string;
  textColor?: string;
  /** Pull downward, in px/s². */
  gravity?: number;
  /** 0–1, how much tags bounce. */
  bounce?: number;
  /** When the tags drop in: as the box scrolls into view, or straight away. */
  trigger?: "inView" | "mount";
  /** Accessible name of the list. */
  label?: string;
};

type Body = {
  el: HTMLElement;
  w: number;
  h: number;
  r: number; // half the height: the round ends
  half: number; // half the straight part
  // Two end points (current and previous, for Verlet).
  ax: number; ay: number; bx: number; by: number;
  pax: number; pay: number; pbx: number; pby: number;
  asleep: boolean;
};

// Closest points between segments p1-q1 and p2-q2 (Ericson, Real-Time Collision Detection, 5.1.9).
function closest(p1x: number, p1y: number, q1x: number, q1y: number, p2x: number, p2y: number, q2x: number, q2y: number) {
  const d1x = q1x - p1x, d1y = q1y - p1y, d2x = q2x - p2x, d2y = q2y - p2y;
  const rx = p1x - p2x, ry = p1y - p2y;
  const a = d1x * d1x + d1y * d1y, e = d2x * d2x + d2y * d2y, f = d2x * rx + d2y * ry;
  let s = 0, t = 0;
  if (a <= 1e-9 && e <= 1e-9) return { s, t };
  if (a <= 1e-9) t = Math.min(1, Math.max(0, f / e));
  else {
    const c = d1x * rx + d1y * ry;
    if (e <= 1e-9) s = Math.min(1, Math.max(0, -c / a));
    else {
      const b = d1x * d2x + d1y * d2y, den = a * e - b * b;
      s = den !== 0 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0;
      t = (b * s + f) / e;
      if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); }
      else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
    }
  }
  return { s, t };
}

/**
 * Tags, skills or logos that drop into a box with real physics, pile up, and can be picked up
 * and thrown with the mouse or a finger. The tags are a real list, so screen readers and keyboards
 * see every one; with reduced motion they sit still in rows.
 */
export default function PhysicsTags({
  tags,
  className = "",
  style,
  height = 360,
  tagClassName = "",
  color = "#f2b705",
  textColor = "#111111",
  gravity = 2400,
  bounce = 0.25,
  trigger = "inView",
  label = "Tags",
}: PhysicsTagsProps) {
  const boxRef = useRef<HTMLUListElement>(null);
  const items = tags.map((t) => (typeof t === "string" ? { label: t } : t));
  const key = items.map((t) => (typeof t.label === "string" ? t.label : "")).join("|");

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.dataset.still = "";
      return;
    }
    let bodies: Body[] = [];
    let W = 0, H = 0;
    let raf = 0;
    let running = false;
    let started = false;
    let visible = false;
    let last = 0;
    let calm = 0;

    const measure = () => {
      W = box.clientWidth;
      H = box.clientHeight;
    };

    const build = () => {
      measure();
      const els = Array.from(box.querySelectorAll<HTMLElement>("[data-ab-tag]"));
      bodies = els.map((el, i) => {
        const w = el.offsetWidth, h = el.offsetHeight;
        const r = h / 2;
        const half = Math.max(0, w / 2 - r);
        // Start above the box, spread out, slightly turned, a few rows high.
        const cx = r + half + Math.random() * Math.max(1, W - 2 * (r + half));
        const cy = -h - (i / Math.max(1, els.length)) * H * 1.2 - Math.random() * 60;
        const a = (Math.random() - 0.5) * 0.9;
        const ca = Math.cos(a) * half, sa = Math.sin(a) * half;
        const vx = (Math.random() - 0.5) * 2;
        return {
          el, w, h, r, half,
          ax: cx - ca, ay: cy - sa, bx: cx + ca, by: cy + sa,
          pax: cx - ca - vx, pay: cy - sa, pbx: cx + ca - vx, pby: cy + sa,
          asleep: false,
        };
      });
    };

    const draw = () => {
      for (const b of bodies) {
        const cx = (b.ax + b.bx) / 2, cy = (b.ay + b.by) / 2;
        let ang = b.half > 0 ? Math.atan2(b.by - b.ay, b.bx - b.ax) : 0;
        // A pill looks the same turned half a circle, so draw it the way that keeps the text upright.
        if (ang > Math.PI / 2) ang -= Math.PI;
        else if (ang < -Math.PI / 2) ang += Math.PI;
        b.el.style.transform = `translate3d(${(cx - b.w / 2).toFixed(1)}px, ${(cy - b.h / 2).toFixed(1)}px, 0) rotate(${ang.toFixed(4)}rad)`;
      }
    };

    // Grabbing
    let grab: { b: Body; s: number; x: number; y: number; id: number; moved: number; sx: number; sy: number } | null = null;

    const step = (dt: number) => {
      const g = gravity * dt * dt;
      const keep = 0.995;
      for (const b of bodies) {
        let vx = (b.ax - b.pax) * keep, vy = (b.ay - b.pay) * keep;
        b.pax = b.ax; b.pay = b.ay; b.ax += vx; b.ay += vy + g;
        vx = (b.bx - b.pbx) * keep; vy = (b.by - b.pby) * keep;
        b.pbx = b.bx; b.pby = b.by; b.bx += vx; b.by += vy + g;
      }
      if (grab) {
        // Pull the grabbed point toward the pointer.
        const b = grab.b;
        const gx = b.ax + (b.bx - b.ax) * grab.s, gy = b.ay + (b.by - b.ay) * grab.s;
        const dx = (grab.x - gx) * 0.35, dy = (grab.y - gy) * 0.35;
        const wa = 1 - grab.s, wb = grab.s, den = wa * wa + wb * wb || 1;
        b.ax += (dx * wa) / den; b.ay += (dy * wa) / den;
        b.bx += (dx * wb) / den; b.by += (dy * wb) / den;
      }
      for (let it = 0; it < 4; it++) {
        // Keep each tag rigid: its two ends stay the same distance apart.
        for (const b of bodies) {
          if (b.half <= 0) { b.bx = b.ax; b.by = b.ay; continue; }
          const dx = b.bx - b.ax, dy = b.by - b.ay;
          const d = Math.hypot(dx, dy) || 1e-6;
          const k = ((d - 2 * b.half) / d) * 0.5;
          b.ax += dx * k; b.ay += dy * k; b.bx -= dx * k; b.by -= dy * k;
        }
        // Tags push each other apart.
        for (let i = 0; i < bodies.length; i++) {
          const A = bodies[i];
          for (let j = i + 1; j < bodies.length; j++) {
            const B = bodies[j];
            const reach = A.r + A.half + B.r + B.half;
            if (Math.abs((A.ax + A.bx) / 2 - (B.ax + B.bx) / 2) > reach || Math.abs((A.ay + A.by) / 2 - (B.ay + B.by) / 2) > reach) continue;
            const { s, t } = closest(A.ax, A.ay, A.bx, A.by, B.ax, B.ay, B.bx, B.by);
            const cax = A.ax + (A.bx - A.ax) * s, cay = A.ay + (A.by - A.ay) * s;
            const cbx = B.ax + (B.bx - B.ax) * t, cby = B.ay + (B.by - B.ay) * t;
            let nx = cax - cbx, ny = cay - cby;
            const dist = Math.hypot(nx, ny);
            const pen = A.r + B.r - dist;
            if (pen <= 0) continue;
            if (dist < 1e-6) { nx = 0; ny = -1; } else { nx /= dist; ny /= dist; }
            const w1 = 1 - s, w2 = s, w3 = 1 - t, w4 = t;
            const den = w1 * w1 + w2 * w2 + w3 * w3 + w4 * w4 || 1;
            const c = pen / den;
            A.ax += nx * c * w1; A.ay += ny * c * w1; A.bx += nx * c * w2; A.by += ny * c * w2;
            B.ax -= nx * c * w3; B.ay -= ny * c * w3; B.bx -= nx * c * w4; B.by -= ny * c * w4;
          }
        }
        // Walls and floor (no ceiling, so tags can drop in from above).
        for (const b of bodies) {
          for (const e of [0, 1]) {
            let x = e ? b.bx : b.ax, y = e ? b.by : b.ay;
            let npx = e ? b.pbx : b.pax, npy = e ? b.pby : b.pay;
            if (y > H - b.r) {
              const vy = y - npy;
              y = H - b.r;
              npy = y + Math.max(0, vy) * bounce;
              npx = x - (x - npx) * 0.85; // floor friction
            }
            if (x < b.r) { const vx = x - npx; x = b.r; npx = x + Math.min(0, vx) * bounce; }
            if (x > W - b.r) { const vx = x - npx; x = W - b.r; npx = x + Math.max(0, vx) * bounce; }
            if (e) { b.bx = x; b.by = y; b.pbx = npx; b.pby = npy; }
            else { b.ax = x; b.ay = y; b.pax = npx; b.pay = npy; }
          }
        }
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(1 / 30, (now - last) / 1000) : 1 / 60;
      last = now;
      const sub = 2;
      for (let i = 0; i < sub; i++) step(dt / sub);
      draw();
      // Stop drawing once everything has come to rest and nobody is holding a tag.
      let motion = 0;
      for (const b of bodies) motion = Math.max(motion, Math.abs(b.ax - b.pax) + Math.abs(b.ay - b.pay) + Math.abs(b.bx - b.pbx) + Math.abs(b.by - b.pby));
      calm = motion < 0.05 && !grab ? calm + 1 : 0;
      if (calm > 60) stop();
    };
    const start = () => {
      if (running || !visible || !started) return;
      running = true;
      calm = 0;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const drop = () => {
      if (started) return;
      started = true;
      build();
      draw();
      box.dataset.live = "";
      start();
    };

    const local = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onDown = (e: PointerEvent) => {
      if (!started || e.button !== 0) return;
      const el = (e.target as Element).closest<HTMLElement>("[data-ab-tag]");
      const b = el && bodies.find((x) => x.el === el);
      if (!b) return;
      const p = local(e);
      const dx = b.bx - b.ax, dy = b.by - b.ay;
      const L = dx * dx + dy * dy;
      const s = L > 0 ? Math.min(1, Math.max(0, ((p.x - b.ax) * dx + (p.y - b.ay) * dy) / L)) : 0;
      grab = { b, s, x: p.x, y: p.y, id: e.pointerId, moved: 0, sx: e.clientX, sy: e.clientY };
      box.setPointerCapture(e.pointerId);
      box.style.cursor = "grabbing";
      e.preventDefault();
      start();
    };
    const onMove = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const p = local(e);
      grab.x = p.x;
      grab.y = p.y;
      grab.moved = Math.max(grab.moved, Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy));
    };
    const onUp = (e: PointerEvent) => {
      if (!grab || e.pointerId !== grab.id) return;
      const g = grab;
      grab = null;
      box.style.cursor = "";
      if (box.hasPointerCapture(e.pointerId)) box.releasePointerCapture(e.pointerId);
      // A tap without a drag opens a link.
      if (g.moved < 6) {
        const a = g.b.el.querySelector("a") ?? (g.b.el.matches("a") ? g.b.el : null);
        (a as HTMLAnchorElement | null)?.click();
      }
    };
    // Links are opened by onUp; stop the browser from also following them after a drag.
    const onClick = (e: MouseEvent) => {
      if (e.isTrusted && (e.target as Element).closest("[data-ab-tag] a") && e.detail > 0) e.preventDefault();
    };

    box.addEventListener("pointerdown", onDown);
    box.addEventListener("pointermove", onMove);
    box.addEventListener("pointerup", onUp);
    box.addEventListener("pointercancel", onUp);
    box.addEventListener("click", onClick);

    const ro = new ResizeObserver(() => {
      const oldW = W;
      measure();
      if (started && oldW && W !== oldW) start();
    });
    ro.observe(box);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          if (!started && trigger === "inView") drop();
          start();
        } else stop();
      },
      { threshold: 0.35 },
    );
    io.observe(box);
    // Measure once fonts are in, so the pills are the right size.
    const ready = document.fonts?.ready ?? Promise.resolve();
    ready.then(() => trigger === "mount" && drop());

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      box.removeEventListener("pointerdown", onDown);
      box.removeEventListener("pointermove", onMove);
      box.removeEventListener("pointerup", onUp);
      box.removeEventListener("pointercancel", onUp);
      box.removeEventListener("click", onClick);
      delete box.dataset.live;
      for (const b of bodies) b.el.style.transform = "";
    };
  }, [key, gravity, bounce, trigger]);

  return (
    <ul
      ref={boxRef}
      aria-label={label}
      data-ab-tags=""
      className={className}
      style={{ height, ...style }}
    >
      <style href="animbits-physics-tags" precedence="animbits">
        {`[data-ab-tags]{position:relative;list-style:none;margin:0;padding:0;overflow:hidden;touch-action:pan-y;user-select:none;-webkit-user-select:none}
[data-ab-tags]>li{position:absolute;left:0;top:0;transform:translate3d(-9999px,0,0);display:inline-flex;align-items:center;white-space:nowrap;border-radius:999px;padding:.55em 1.1em;font-weight:700;line-height:1;cursor:grab;will-change:transform}
[data-ab-tags]>li a{color:inherit;text-decoration:none}
[data-ab-tags][data-still]{display:flex;flex-wrap:wrap;align-content:flex-end;gap:8px;padding:8px}
[data-ab-tags][data-still]>li{position:static;transform:none}
@media (prefers-reduced-motion: reduce){[data-ab-tags]{display:flex;flex-wrap:wrap;align-content:flex-end;gap:8px;padding:8px}[data-ab-tags]>li{position:static;transform:none}}`}
      </style>
      {items.map((t, i) => (
        <li
          key={i}
          data-ab-tag=""
          className={tagClassName}
          style={{ background: t.color ?? color, color: t.textColor ?? textColor }}
        >
          {t.href ? <a href={t.href} draggable={false}>{t.label}</a> : t.label}
        </li>
      ))}
    </ul>
  );
}
