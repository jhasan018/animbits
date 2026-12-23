"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type Foil = "rainbow" | "gold" | "silver";
type Pattern = "lines" | "dots" | "waves" | "none";

type HoloCardProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Corner radius, in px. */
  radius?: number;
  /** Max tilt in degrees. */
  maxTilt?: number;
  /** Colors of the foil: a preset, or any CSS gradient. */
  foil?: Foil | string;
  /** Texture the foil is printed in: a preset, or an image URL (white areas shine). */
  pattern?: Pattern | string;
  /** 0–1, strength of the foil. */
  intensity?: number;
  /** 0–1, strength of the bright spot under the light. */
  glare?: number;
  /** Sway gently when nobody is touching it. */
  idle?: boolean;
  /** Tilt with the phone. iPhones ask for permission on the first tap. */
  gyro?: boolean;
};

const FOILS: Record<Foil, string> = {
  rainbow:
    "linear-gradient(115deg, #ff5f6d 0%, #ffc371 16%, #fff95b 28%, #47e3a1 42%, #38bdf8 56%, #8b5cf6 70%, #f472b6 84%, #ff5f6d 100%)",
  gold: "linear-gradient(115deg, #7a5200 0%, #f2b705 18%, #fff3b0 32%, #c48a00 48%, #ffe27a 64%, #8a6000 80%, #f2b705 100%)",
  silver: "linear-gradient(115deg, #6b7280 0%, #e5e7eb 18%, #ffffff 30%, #9ca3af 46%, #f3f4f6 62%, #6b7280 80%, #d1d5db 100%)",
};

const svg = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const PATTERNS: Record<Exclude<Pattern, "none">, string> = {
  lines: svg(
    `<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><path d='M-2 2l4-4M0 8l8-8M6 10l4-4' stroke='white' stroke-width='1.6'/></svg>`,
  ),
  dots: svg(`<svg xmlns='http://www.w3.org/2000/svg' width='7' height='7'><circle cx='3.5' cy='3.5' r='1.5' fill='white'/></svg>`),
  waves: svg(
    `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='10'><path d='M0 5q6-5 12 0t12 0' fill='none' stroke='white' stroke-width='1.6'/></svg>`,
  ),
};

/**
 * A card with a holographic foil that shifts as it tilts toward the cursor (or with the phone).
 * Put any content inside. Mark parts with `data-depth="20"` and they shift with the tilt, as if raised off the card.
 *
 *   <HoloCard foil="gold" pattern="lines">
 *     <img src="/badge.webp" alt="" />
 *     <h3 data-depth="30">Rahim Uddin</h3>
 *   </HoloCard>
 */
export default function HoloCard({
  children,
  className = "",
  style,
  radius = 18,
  maxTilt = 14,
  foil = "rainbow",
  pattern = "lines",
  intensity = 0.7,
  glare = 0.6,
  idle = true,
  gyro = true,
}: HoloCardProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const card = cardRef.current;
    if (!outer || !card) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Marked children shift with the tilt, so they look raised off the card.
    const layers = Array.from(card.querySelectorAll<HTMLElement>("[data-depth]")).map((el) => ({
      el,
      d: parseFloat(el.dataset.depth || "0") || 0,
    }));

    // Pointer position on the card, 0..1, and how "active" the card is.
    const s = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, a: 0, ta: 0 };
    let mode: "idle" | "pointer" | "gyro" = "idle";
    let raf = 0;
    let running = false;
    let visible = false;
    let t0 = 0;

    const write = () => {
      const rx = (0.5 - s.y) * maxTilt * 2;
      const ry = (s.x - 0.5) * maxTilt * 2;
      card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      card.style.setProperty("--mx", `${(s.x * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${(s.y * 100).toFixed(1)}%`);
      card.style.setProperty("--a", s.a.toFixed(3));
      // The foil slides further than the light, which is what makes it look printed into the card.
      card.style.setProperty("--fx", `${(50 + (s.x - 0.5) * 160).toFixed(1)}%`);
      card.style.setProperty("--fy", `${(50 + (s.y - 0.5) * 160).toFixed(1)}%`);
      for (const { el, d } of layers) el.style.transform = `translate3d(${((s.x - 0.5) * d * 0.6).toFixed(2)}px, ${((s.y - 0.5) * d * 0.6).toFixed(2)}px, 0)`;
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!t0) t0 = now;
      if (mode === "idle") {
        const t = (now - t0) / 1000;
        s.tx = idle ? 0.5 + Math.sin(t * 0.7) * 0.22 : 0.5;
        s.ty = idle ? 0.5 + Math.cos(t * 0.53) * 0.16 : 0.5;
        s.ta = idle ? 0.45 : 0;
      }
      const k = mode === "pointer" ? 0.18 : 0.08;
      s.x += (s.tx - s.x) * k;
      s.y += (s.ty - s.y) * k;
      s.a += (s.ta - s.a) * 0.1;
      write();
    };
    const start = () => {
      if (running || reduced || !visible) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    if (reduced) {
      // A fixed, flattering angle: the foil shows but nothing moves.
      s.x = 0.62;
      s.y = 0.38;
      s.a = 0.5;
      write();
      return;
    }
    write();

    const onMove = (e: PointerEvent) => {
      const r = outer.getBoundingClientRect();
      s.tx = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      s.ty = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      s.ta = 1;
      mode = "pointer";
    };
    const onLeave = () => {
      mode = gyroOn ? "gyro" : "idle";
      if (!gyroOn) {
        s.tx = 0.5;
        s.ty = 0.5;
      }
    };

    let gyroOn = false;
    let base: { b: number; g: number } | null = null;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.beta == null || e.gamma == null) return;
      base ??= { b: e.beta, g: e.gamma };
      gyroOn = true;
      if (mode === "pointer") return;
      mode = "gyro";
      s.tx = Math.max(0, Math.min(1, 0.5 + (e.gamma - base.g) / 50));
      s.ty = Math.max(0, Math.min(1, 0.5 + (e.beta - base.b) / 50));
      s.ta = 1;
    };
    type DOE = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> };
    const DO = (typeof DeviceOrientationEvent !== "undefined" ? DeviceOrientationEvent : null) as DOE | null;
    const askGyro = () => {
      DO?.requestPermission?.()
        .then((r) => r === "granted" && window.addEventListener("deviceorientation", onTilt))
        .catch(() => {});
    };
    const touchScreen = window.matchMedia("(pointer: coarse)").matches;
    if (gyro && touchScreen && DO) {
      if (typeof DO.requestPermission === "function") outer.addEventListener("click", askGyro, { once: true });
      else window.addEventListener("deviceorientation", onTilt);
    }

    outer.addEventListener("pointermove", onMove);
    outer.addEventListener("pointerleave", onLeave);
    outer.addEventListener("pointercancel", onLeave);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(outer);

    return () => {
      stop();
      io.disconnect();
      outer.removeEventListener("pointermove", onMove);
      outer.removeEventListener("pointerleave", onLeave);
      outer.removeEventListener("pointercancel", onLeave);
      outer.removeEventListener("click", askGyro);
      window.removeEventListener("deviceorientation", onTilt);
    };
  }, [maxTilt, idle, gyro]);

  const foilBg = foil in FOILS ? FOILS[foil as Foil] : foil;
  // The foil shows through the pattern, and only inside a soft band that slides with the tilt.
  const band = "linear-gradient(115deg, transparent 22%, #000 42%, #000 58%, transparent 78%)";
  const tex =
    pattern === "none"
      ? "linear-gradient(#000, #000)"
      : pattern in PATTERNS
        ? PATTERNS[pattern as keyof typeof PATTERNS]
        : `url("${pattern}")`;
  const mask = `${tex}, ${band}`;

  return (
    <div ref={outerRef} className={className} style={{ perspective: 900, ...style }}>
      <div ref={cardRef} data-ab-holo="" style={{ borderRadius: radius }}>
        <style href="animbits-holo-card" precedence="animbits">
          {`[data-ab-holo]{position:relative;height:100%;transform-style:preserve-3d;transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));isolation:isolate}
[data-ab-holo]>.ab-holo-face{position:relative;height:100%;border-radius:inherit;overflow:hidden}
[data-ab-holo] .ab-holo-foil,[data-ab-holo] .ab-holo-glare{position:absolute;inset:0;border-radius:inherit;pointer-events:none}
[data-ab-holo] .ab-holo-foil{background-size:300% 300%;background-position:var(--fx,50%) var(--fy,50%);mix-blend-mode:color-dodge;-webkit-mask-size:auto,300% 300%;mask-size:auto,300% 300%;-webkit-mask-position:0 0,var(--fx,50%) var(--fy,50%);mask-position:0 0,var(--fx,50%) var(--fy,50%);-webkit-mask-composite:source-in;mask-composite:intersect;filter:saturate(1.3);opacity:calc(var(--i) * (.35 + .65 * var(--a,0)))}
[data-ab-holo] .ab-holo-glare{background:radial-gradient(circle at var(--mx,50%) var(--my,50%),rgba(255,255,255,.75) 0%,rgba(255,255,255,.15) 28%,transparent 55%);mix-blend-mode:overlay;opacity:calc(var(--g) * var(--a,0))}
[data-ab-holo] .ab-holo-edge{position:absolute;inset:0;border-radius:inherit;pointer-events:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
@media (prefers-reduced-motion: reduce){[data-ab-holo]{transform:rotateX(4deg) rotateY(-6deg)}}`}
        </style>
        <div className="ab-holo-face" style={{ ["--i" as string]: intensity, ["--g" as string]: glare }}>
          {children}
          <div
            className="ab-holo-foil"
            aria-hidden="true"
            style={{ backgroundImage: foilBg, WebkitMaskImage: mask, maskImage: mask }}
          />
          <div className="ab-holo-glare" aria-hidden="true" />
          <div className="ab-holo-edge" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
