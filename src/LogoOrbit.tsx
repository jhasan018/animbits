"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LogoMark, logoCss, srCss, type Logo, type LogoMono, type LogoTone } from "./lib/logos";

type LogoOrbitProps = {
  /** Partner or integration logos that circle the centre. */
  logos: Logo[];
  /** What sits in the middle: your logo or any element. */
  center: ReactNode;
  /** Number of rings. Logos are shared out, more on the outer rings. */
  rings?: number;
  /** Speed of the inner ring in degrees per second; outer rings are slower and turn the other way. */
  speed?: number;
  /** Width and height. Any CSS length. */
  size?: string;
  /** Size of each logo badge, px (smaller on small screens). */
  badgeSize?: number;
  /** "pill" badges widen to fit wordmarks; "circle" suits square icons. */
  shape?: "pill" | "circle";
  /** Draw the ring lines. */
  showRings?: boolean;
  /** Draw a line from the centre to the logo under the pointer. */
  beam?: boolean;
  color?: LogoTone;
  mono?: LogoMono;
  /** Accent for the beam and focus ring. */
  accent?: string;
  /** Accessible name of the list. */
  label?: string;
  className?: string;
  style?: CSSProperties;
};

function share(n: number, rings: number): number[] {
  // Logos per ring in proportion to the ring's size (circumference), inner first.
  const radii = Array.from({ length: rings }, (_, k) => k + 1.4);
  const sum = radii.reduce((a, b) => a + b, 0);
  const out = radii.map((r) => Math.max(1, Math.round((n * r) / sum)));
  let diff = n - out.reduce((a, b) => a + b, 0);
  for (let k = rings - 1; diff !== 0; k = (k - 1 + rings) % rings) {
    if (diff > 0) {
      out[k]++;
      diff--;
    } else if (out[k] > 1) {
      out[k]--;
      diff++;
    }
  }
  return out;
}

/**
 * Your logo in the middle with partner or integration logos circling it on rings that turn at different
 * speeds. Hovering or focusing a logo pauses its ring, shows its name and draws a line to it.
 */
export default function LogoOrbit({
  logos,
  center,
  rings = 2,
  speed = 9,
  size = "min(620px, 100%)",
  badgeSize = 68,
  shape = "pill",
  showRings = true,
  beam = true,
  color = "hover",
  mono = "grey",
  accent = "#f2b705",
  label = "Works with",
  className = "",
  style,
}: LogoOrbitProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<SVGLineElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const activeRef = useRef<number | null>(null);
  activeRef.current = active;
  const R = Math.max(1, Math.min(4, Math.round(rings)));
  const layout = useMemo(() => {
    const counts = share(logos.length, Math.min(R, logos.length || 1));
    const items: { ring: number; angle: number }[] = [];
    counts.forEach((c, ring) => {
      const offset = ring * 0.6; // stagger rings so badges don't line up
      for (let j = 0; j < c; j++) items.push({ ring, angle: offset + (j / c) * Math.PI * 2 });
    });
    return { items, rings: counts.length };
  }, [logos.length, R]);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const badges = Array.from(root.querySelectorAll<HTMLElement>(".ab-orb-item"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = root.clientWidth, raf = 0, last = performance.now(), visible = true;
    const rot = new Array(layout.rings).fill(0); // current turn of each ring (radians)
    const vel = new Array(layout.rings).fill(1); // 0..1, eases to 0 when the ring is paused
    const radius = (ring: number) => {
      const b = Math.min(badgeSize, W * 0.13);
      const outer = W / 2 - b / 2 - 4;
      // Keep the inner ring clear of whatever sits in the middle.
      const c = root.querySelector<HTMLElement>(".ab-orb-center");
      const half = c ? Math.max(c.offsetWidth, c.offsetHeight) / 2 : 0;
      const inner = Math.min(outer, Math.max(W * 0.2, b * 1.6, half * 1.3 + b * (shape === "pill" ? 0.9 : 0.55)));
      return layout.rings === 1 ? outer : inner + ((outer - inner) * ring) / (layout.rings - 1);
    };
    const place = () => {
      const b = Math.min(badgeSize, W * 0.13);
      root.style.setProperty("--ab-orb-b", `${b}px`);
      layout.items.forEach((it, i) => {
        const a = it.angle + rot[it.ring], r = radius(it.ring);
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        badges[i]?.style.setProperty("transform", `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`);
        if (i === activeRef.current && beamRef.current) {
          beamRef.current.setAttribute("x2", String(W / 2 + x));
          beamRef.current.setAttribute("y2", String(W / 2 + y));
        }
      });
      root.querySelectorAll<SVGCircleElement>(".ab-orb-ring").forEach((c, k) => c.setAttribute("r", String(radius(k))));
      root.querySelector("svg")?.setAttribute("viewBox", `0 0 ${W} ${W}`);
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      const act = activeRef.current;
      const pausedRing = act == null ? -1 : layout.items[act]?.ring;
      for (let k = 0; k < layout.rings; k++) {
        const target = k === pausedRing ? 0 : 1;
        vel[k] += (target - vel[k]) * (1 - Math.pow(0.001, dt));
        const dir = k % 2 ? -1 : 1, slow = 1 / (1 + k * 0.45);
        rot[k] += ((speedRef.current * Math.PI) / 180) * dir * slow * vel[k] * dt;
      }
      place();
    };
    const ro = new ResizeObserver(() => {
      W = root.clientWidth;
      place();
    });
    ro.observe(root);
    place();
    if (!reduced) raf = requestAnimationFrame(tick);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = performance.now();
    });
    io.observe(root);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [layout, badgeSize, shape]);

  // Keep the beam on the active badge when motion is off (the loop doesn't run then).
  useEffect(() => {
    const root = rootRef.current, line = beamRef.current;
    if (!root || !line || active == null) return;
    const b = root.querySelectorAll<HTMLElement>(".ab-orb-item")[active];
    if (!b) return;
    const rb = root.getBoundingClientRect(), bb = b.getBoundingClientRect();
    line.setAttribute("x2", String(bb.left + bb.width / 2 - rb.left));
    line.setAttribute("y2", String(bb.top + bb.height / 2 - rb.top));
  }, [active]);

  return (
    <div
      ref={rootRef}
      className={className}
      data-ab-orb=""
      data-mono={color === "always" ? undefined : mono}
      data-active={active != null ? "" : undefined}
      data-shape={shape}
      role="region"
      aria-label={label}
      style={{ ["--ab-orb-accent" as string]: accent, width: size, ...style }}
    >
      <style href="animbits-logo-orbit" precedence="animbits">
        {`[data-ab-orb]{position:relative;aspect-ratio:1;margin-inline:auto;--ab-orb-b:68px;--ab-logo-h:calc(var(--ab-orb-b) * .42);--ab-logo-w:calc(var(--ab-orb-b) * .72)}
[data-ab-orb][data-shape=pill]{--ab-logo-h:calc(var(--ab-orb-b) * .3);--ab-logo-w:calc(var(--ab-orb-b) * 1.8)}
[data-ab-orb] svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
[data-ab-orb] .ab-orb-ring{fill:none;stroke:currentColor;stroke-opacity:.16;stroke-dasharray:3 6}
[data-ab-orb] .ab-orb-beam{stroke:var(--ab-orb-accent);stroke-width:1.5;stroke-dasharray:4 5;animation:ab-orb-flow .9s linear infinite;opacity:0;transition:opacity .25s}
[data-ab-orb][data-active] .ab-orb-beam{opacity:.9}
@keyframes ab-orb-flow{to{stroke-dashoffset:-18}}
[data-ab-orb] .ab-orb-center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:grid;place-items:center;z-index:2}
[data-ab-orb] .ab-orb-center::before{content:"";position:absolute;inset:-26%;border-radius:50%;background:radial-gradient(closest-side,color-mix(in srgb,var(--ab-orb-accent) 30%,transparent),transparent);z-index:-1;animation:ab-orb-glow 3.2s ease-in-out infinite}
@keyframes ab-orb-glow{50%{transform:scale(1.15);opacity:.6}}
[data-ab-orb] ul{list-style:none;margin:0;padding:0}
[data-ab-orb] .ab-orb-item{position:absolute;left:50%;top:50%;width:0;height:0;z-index:1;will-change:transform}
[data-ab-orb] .ab-orb-badge{position:absolute;left:0;top:0;box-sizing:border-box;width:var(--ab-orb-b);height:var(--ab-orb-b);translate:-50% -50%;border-radius:50%;display:grid;place-items:center;background:rgba(127,127,127,.12);border:1px solid rgba(127,127,127,.24);backdrop-filter:blur(6px);transition:transform .35s cubic-bezier(.34,1.56,.64,1),border-color .25s,background .25s}
[data-ab-orb][data-shape=pill] .ab-orb-badge{width:auto;min-width:calc(var(--ab-orb-b) * .62);height:calc(var(--ab-orb-b) * .62);padding:0 calc(var(--ab-orb-b) * .2);border-radius:99px}
[data-ab-orb] .ab-orb-item[data-on] .ab-orb-badge{transform:scale(1.18);border-color:var(--ab-orb-accent);background:rgba(127,127,127,.2)}
[data-ab-orb] .ab-orb-item[data-on]{z-index:3}
[data-ab-orb] .ab-orb-name{position:absolute;left:0;top:calc(var(--ab-orb-b) * .5 + 8px);transform:translateX(-50%) translateY(-4px);white-space:nowrap;font-size:12px;font-weight:600;padding:4px 9px;border-radius:99px;background:#fff;color:#111;box-shadow:0 4px 14px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .2s,transform .25s}
[data-ab-orb] .ab-orb-item[data-on] .ab-orb-name{opacity:1;transform:translateX(-50%)}
[data-ab-orb] .ab-orb-badge .ab-logo:focus-visible{outline:none}
[data-ab-orb] .ab-orb-badge .ab-logo img,[data-ab-orb] .ab-orb-badge .ab-logo>span>svg{max-width:var(--ab-logo-w)}
[data-ab-orb] .ab-orb-badge:focus-within{outline:2px solid var(--ab-orb-accent);outline-offset:3px}
@media (prefers-reduced-motion:reduce){[data-ab-orb] .ab-orb-beam,[data-ab-orb] .ab-orb-center::before{animation:none}[data-ab-orb] .ab-orb-badge{transition:none}}
${logoCss("[data-ab-orb]")}
${srCss("[data-ab-orb]")}`}
      </style>
      <svg aria-hidden="true">
        {showRings ? Array.from({ length: layout.rings }, (_, k) => <circle key={k} className="ab-orb-ring" cx="50%" cy="50%" r="0" />) : null}
        {beam ? <line ref={beamRef} className="ab-orb-beam" x1="50%" y1="50%" x2="50%" y2="50%" /> : null}
      </svg>
      <div className="ab-orb-center">{center}</div>
      <ul aria-label={label}>
        {logos.map((l, i) => (
          <li
            key={`${l.name}-${i}`}
            className="ab-orb-item"
            data-tone={color}
            data-on={active === i ? "" : undefined}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
            // Touch: tap to show the name and pause the ring; tap again to let it go.
            onClick={() => setActive((a) => (a === i ? null : i))}
            onFocus={() => setActive(i)}
            onBlur={() => setActive(null)}
          >
            <div className="ab-orb-badge" tabIndex={l.href ? undefined : 0} aria-label={l.href ? undefined : l.name} role={l.href ? undefined : "img"}>
              <LogoMark logo={l} hidden={!l.href} />
            </div>
            <span className="ab-orb-name" aria-hidden="true">{l.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
