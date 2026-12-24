"use client";

import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { LogoMark, logoCss, logoVars, srCss, type Logo, type LogoMono, type LogoTone } from "./lib/logos";

export type { Logo };

type LogoMarqueeProps = {
  logos: Logo[];
  /** Number of rows. Rows run in opposite directions. */
  rows?: number;
  /** Speed in px per second. */
  speed?: number;
  /** Direction of the first row. */
  direction?: "left" | "right";
  /** Space between logos, px. */
  gap?: number;
  /** Logo height, px. Every logo is set to this height… */
  logoHeight?: number;
  /** …and no wider than this, so long wordmarks don't take over. */
  logoMaxWidth?: number;
  /** Speed up while the page scrolls, and follow the scroll direction. */
  scrollBoost?: boolean;
  /** Speed while the pointer is over a row, as a share of normal speed (0 stops it). */
  hoverSpeed?: number;
  /** Drag (or swipe) the rows. */
  draggable?: boolean;
  /** Fade the left and right edges. */
  fade?: boolean;
  /** When logos show their colours: on hover (default), always, or never. */
  color?: LogoTone;
  /** How logos look when not in colour. "white" or "black" make one-colour silhouettes for dark or light backgrounds. */
  mono?: LogoMono;
  /** Accessible name of the list. */
  label?: string;
  className?: string;
  style?: CSSProperties;
};

/** Split logos across rows so each row has different ones (when there are enough). */
function splitRows(logos: Logo[], rows: number): Logo[][] {
  if (rows <= 1) return [logos];
  if (logos.length < rows * 4) return Array.from({ length: rows }, (_, r) => [...logos.slice(r * 2), ...logos.slice(0, r * 2)]);
  const out: Logo[][] = Array.from({ length: rows }, () => []);
  logos.forEach((l, i) => out[i % rows].push(l));
  return out;
}

/**
 * Client or partner logos in endless rows. Rows run in opposite directions, speed up as the page scrolls,
 * slow down on hover and can be dragged. They pause off-screen and become a still grid with reduced motion.
 */
export default function LogoMarquee({
  logos,
  rows = 1,
  speed = 40,
  direction = "left",
  gap = 64,
  logoHeight = 36,
  logoMaxWidth = 170,
  scrollBoost = true,
  hoverSpeed = 0.25,
  draggable = true,
  fade = true,
  color = "hover",
  mono = "grey",
  label = "Our clients",
  className = "",
  style,
}: LogoMarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const sets = useMemo(() => splitRows(logos, Math.max(1, Math.round(rows))), [logos, rows]);
  const cfg = useRef({ speed, hoverSpeed, scrollBoost, draggable, direction });
  cfg.current = { speed, hoverSpeed, scrollBoost, draggable, direction };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.dataset.still = "";
      return;
    }
    delete root.dataset.still;
    const rowEls = Array.from(root.querySelectorAll<HTMLElement>(".ab-mq-row"));
    type Row = { el: HTMLElement; track: HTMLElement; first: HTMLElement; w: number; x: number; v: number; dir: number; hover: boolean; focus: boolean; drag: null | { id: number; sx: number; lx: number; lt: number; vx: number; moved: boolean } };
    const state: Row[] = rowEls.map((el, i) => ({
      el,
      track: el.querySelector<HTMLElement>(".ab-mq-track")!,
      first: el.querySelector<HTMLElement>(".ab-mq-set")!,
      w: 0,
      x: 0,
      v: 0,
      dir: (cfg.current.direction === "left" ? -1 : 1) * (i % 2 ? -1 : 1),
      hover: false,
      focus: false,
      drag: null,
    }));

    // Enough copies of each set to cover the row twice over, so the loop never shows a gap.
    const fill = () => {
      for (const r of state) {
        r.w = r.first.offsetWidth;
        if (!r.w) continue;
        const need = Math.ceil(r.el.clientWidth / r.w) + 1;
        const have = r.track.children.length;
        for (let k = have; k < need + 1; k++) {
          const c = r.first.cloneNode(true) as HTMLElement;
          c.setAttribute("aria-hidden", "true");
          c.removeAttribute("role");
          c.removeAttribute("aria-label");
          c.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
          c.querySelectorAll("img").forEach((img) => img.setAttribute("alt", ""));
          c.querySelectorAll(".ab-sr").forEach((s) => s.remove());
          c.querySelectorAll("li").forEach((li) => li.removeAttribute("role"));
          r.track.appendChild(c);
        }
      }
    };
    fill();
    const ro = new ResizeObserver(fill);
    state.forEach((r) => {
      ro.observe(r.el);
      ro.observe(r.first);
    });

    // Scroll speed adds a boost in the scroll's direction (down: forward, up: backward).
    let boost = 0, sign = 1, lastY = window.scrollY, lastT = performance.now();
    const onScroll = () => {
      if (!cfg.current.scrollBoost) return;
      const now = performance.now(), dy = window.scrollY - lastY, dt = Math.max(16, now - lastT);
      lastY = window.scrollY;
      lastT = now;
      if (dy) sign = dy > 0 ? 1 : -1;
      boost = Math.min(5, Math.max(boost, (Math.abs(dy) / dt) * 3.2));
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const cleanups: (() => void)[] = [];
    for (const r of state) {
      const el = r.el;
      const enter = (e: PointerEvent) => e.pointerType === "mouse" && (r.hover = true);
      const leave = () => (r.hover = false);
      const focusIn = (e: FocusEvent) => {
        r.focus = true;
        // Bring the focused logo into view.
        const item = (e.target as HTMLElement).closest("li");
        if (item && r.w) {
          const box = el.getBoundingClientRect(), ib = item.getBoundingClientRect();
          if (ib.left < box.left + 40 || ib.right > box.right - 40) {
            r.x += box.left + box.width / 2 - (ib.left + ib.width / 2);
          }
        }
      };
      const focusOut = () => (r.focus = false);
      const down = (e: PointerEvent) => {
        if (!cfg.current.draggable || e.button !== 0) return;
        r.drag = { id: e.pointerId, sx: e.clientX, lx: e.clientX, lt: performance.now(), vx: 0, moved: false };
      };
      const move = (e: PointerEvent) => {
        const d = r.drag;
        if (!d || d.id !== e.pointerId) return;
        if (!d.moved && Math.abs(e.clientX - d.sx) > 6) {
          d.moved = true;
          el.setPointerCapture(e.pointerId);
          el.dataset.dragging = "";
        }
        if (!d.moved) return;
        const now = performance.now(), dx = e.clientX - d.lx;
        d.vx = (dx / Math.max(1, now - d.lt)) * 1000;
        d.lx = e.clientX;
        d.lt = now;
        r.x += dx;
      };
      const up = (e: PointerEvent) => {
        const d = r.drag;
        if (!d || d.id !== e.pointerId) return;
        if (d.moved) {
          // Fling: carry the release speed, which then eases back to normal.
          r.v = Math.max(-3000, Math.min(3000, d.vx));
          if (Math.abs(d.vx) > 30) r.dir = d.vx > 0 ? 1 : -1;
        }
        r.drag = null;
        delete el.dataset.dragging;
      };
      const click = (e: MouseEvent) => {
        // A drag isn't a click on a logo link.
        if (el.dataset.justDragged != null) {
          e.preventDefault();
          e.stopPropagation();
        }
      };
      const upFlag = () => {
        if (el.dataset.dragging != null) {
          el.dataset.justDragged = "";
          setTimeout(() => delete el.dataset.justDragged, 0);
        }
      };
      el.addEventListener("pointerenter", enter);
      el.addEventListener("pointerleave", leave);
      el.addEventListener("focusin", focusIn);
      el.addEventListener("focusout", focusOut);
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", upFlag, true);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      el.addEventListener("click", click, true);
      cleanups.push(() => {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
        el.removeEventListener("focusin", focusIn);
        el.removeEventListener("focusout", focusOut);
        el.removeEventListener("pointerdown", down);
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", upFlag, true);
        el.removeEventListener("pointerup", up);
        el.removeEventListener("pointercancel", up);
        el.removeEventListener("click", click, true);
      });
    }

    let raf = 0, last = performance.now(), visible = true;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible) return;
      boost *= Math.pow(0.04, dt); // fades out in about a second
      for (const r of state) {
        if (!r.w) continue;
        if (!r.drag?.moved) {
          const c = cfg.current;
          const base = r.focus ? 0 : c.speed * (r.hover ? c.hoverSpeed : 1);
          const scrolled = c.scrollBoost ? boost * c.speed * sign : 0;
          const target = r.dir * base + (r.hover || r.focus ? 0 : r.dir * scrolled);
          r.v += (target - r.v) * (1 - Math.pow(0.02, dt)); // ease toward the target speed
          r.x += r.v * dt;
        }
        r.x = (((r.x % r.w) + r.w) % r.w) - r.w; // keep within one set's width
        r.track.style.transform = `translate3d(${r.x.toFixed(2)}px,0,0)`;
      }
    };
    raf = requestAnimationFrame(tick);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = performance.now();
    });
    io.observe(root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      cleanups.forEach((f) => f());
      // Remove the copies so a re-render starts clean.
      state.forEach((r) => {
        Array.from(r.track.children).slice(1).forEach((c) => c.remove());
        r.track.style.transform = "";
      });
    };
  }, [sets]);

  return (
    <div
      ref={rootRef}
      className={className}
      data-ab-mq=""
      data-mono={color === "never" ? mono : color === "always" ? undefined : mono}
      data-fade={fade ? "" : undefined}
      role="region"
      aria-label={label}
      style={{ ...logoVars(logoHeight, logoMaxWidth), ["--ab-mq-gap" as string]: `${gap}px`, ...style }}
    >
      <style href="animbits-logo-marquee" precedence="animbits">
        {`[data-ab-mq]{display:grid;gap:calc(var(--ab-logo-h) * .9);overflow:hidden}
[data-ab-mq] .ab-mq-row{overflow:hidden;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}
[data-ab-mq] .ab-mq-row[data-dragging]{cursor:grabbing}
[data-ab-mq][data-fade] .ab-mq-row{-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
[data-ab-mq] .ab-mq-track{display:flex;width:max-content;will-change:transform}
[data-ab-mq] .ab-mq-set{display:flex;align-items:center;list-style:none;margin:0;padding:0}
[data-ab-mq] .ab-mq-set li{flex:none;padding:6px calc(var(--ab-mq-gap) / 2)}
[data-ab-mq] .ab-mq-set li:hover .ab-logo{transform:scale(1.06)}
[data-ab-mq][data-still] .ab-mq-row{cursor:auto;-webkit-mask-image:none;mask-image:none}
[data-ab-mq][data-still] .ab-mq-track{width:auto;transform:none!important}
[data-ab-mq][data-still] .ab-mq-set{flex-wrap:wrap;justify-content:center;row-gap:20px}
[data-ab-mq][data-still] .ab-mq-set[aria-hidden]{display:none}
${logoCss("[data-ab-mq]")}
${srCss("[data-ab-mq]")}`}
      </style>
      {sets.map((set, r) => (
        <div className="ab-mq-row" key={r}>
          <div className="ab-mq-track">
            <ul className="ab-mq-set" role="list" aria-label={sets.length > 1 ? `${label}, row ${r + 1}` : undefined}>
              {set.map((l, i) => (
                <li key={`${l.name}-${i}`} data-tone={color}>
                  <LogoMark logo={l} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}
