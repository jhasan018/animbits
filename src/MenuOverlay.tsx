"use client";

import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type MenuItem = {
  label: string;
  href: string;
  /** Picture shown beside the links while this one is hovered or focused. */
  image?: string;
  /** Small text after the label, e.g. a count or "New". */
  meta?: string;
};

type MenuOverlayProps = {
  items: MenuItem[];
  /** Extra content at the bottom of the menu: contact details, social links. */
  footer?: ReactNode;
  /** How the menu opens: a circle growing from the button, or vertical panels dropping in. */
  shape?: "circle" | "panels";
  /** Background of the open menu. */
  color?: string;
  /** Text color of the open menu. */
  textColor?: string;
  /** Text on the button when closed and open. */
  openLabel?: string;
  closeLabel?: string;
  /** Class for the button (position it where your header needs it). */
  buttonClassName?: string;
  buttonStyle?: CSSProperties;
  /** Class for the menu links (font, size). */
  linkClassName?: string;
  /** Called when a link is chosen, e.g. to navigate with your router. Return false to keep the default link behavior. */
  onNavigate?: (item: MenuItem) => void | boolean;
  /** Accessible name of the menu. */
  label?: string;
  zIndex?: number;
};

const PANELS = 5;

/**
 * A full-screen menu that opens from its button: a circle grows out of the button (or panels drop in),
 * then big links rise in one after another. Hovering a link shows its picture.
 * Focus stays inside while it's open, Escape closes it, and focus returns to the button.
 */
export default function MenuOverlay({
  items,
  footer,
  shape = "circle",
  color = "#111111",
  textColor = "#f5f5f5",
  openLabel = "Menu",
  closeLabel = "Close",
  buttonClassName = "",
  buttonStyle,
  linkClassName = "",
  onNavigate,
  label = "Site menu",
  zIndex = 1000,
}: MenuOverlayProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false); // stays true while the close animation plays
  const [hover, setHover] = useState<number | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const origin = useRef({ x: 0, y: 0, r: 0, rect: null as DOMRect | null });
  const id = useId();
  const returnFocus = useRef(false);

  // Once the menu has closed and the button is visible again, give it focus back.
  useEffect(() => {
    if (!visible && returnFocus.current) {
      returnFocus.current = false;
      btnRef.current?.focus({ preventScroll: true });
    }
  }, [visible]);

  useEffect(() => setMounted(true), []);

  const measure = () => {
    const b = btnRef.current?.getBoundingClientRect();
    if (!b) return;
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    const w = window.innerWidth, h = window.innerHeight;
    origin.current = { x, y, r: Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) + 20, rect: b };
  };

  const show = () => {
    measure();
    setVisible(true);
    setOpen(true);
  };
  const hide = useCallback(() => setOpen(false), []);

  // Open/close animation, scroll lock and focus handling.
  useEffect(() => {
    const panel = panelRef.current;
    if (!visible || !panel) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { x, y, r } = origin.current;
    const html = document.documentElement;
    const panels = Array.from(panel.querySelectorAll<HTMLElement>(".ab-mo-panel"));
    const links = Array.from(panel.querySelectorAll<HTMLElement>(".ab-mo-link"));
    const rest = Array.from(panel.querySelectorAll<HTMLElement>(".ab-mo-fade"));
    const anims: Animation[] = [];
    const run = (el: Element, k: Keyframe[], o: KeyframeAnimationOptions) => {
      const a = el.animate(k, { fill: "both", ...o });
      anims.push(a);
      return a;
    };

    if (open) {
      const prevOverflow = html.style.overflow;
      const gutter = window.innerWidth - html.clientWidth;
      html.style.overflow = "hidden";
      if (gutter) html.style.paddingRight = `${gutter}px`;
      requestAnimationFrame(() => closeRef.current?.focus({ preventScroll: true }));
      if (reduced) {
        run(panel, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      } else {
        if (shape === "circle") run(panel, [{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${r}px at ${x}px ${y}px)` }], { duration: 750, easing: "cubic-bezier(.76,0,.24,1)" });
        else panels.forEach((p, i) => run(p, [{ transform: "translateY(-101%)" }, { transform: "none" }], { duration: 650, delay: i * 55, easing: "cubic-bezier(.76,0,.24,1)" }));
        const lead = shape === "circle" ? 260 : 520;
        links.forEach((l, i) => run(l, [{ transform: "translateY(110%)" }, { transform: "none" }], { duration: 800, delay: lead + i * 70, easing: "cubic-bezier(.22,1,.36,1)" }));
        rest.forEach((el) => run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: lead + 190 }));
      }
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          hide();
        } else if (e.key === "Tab") {
          // Keep focus inside the menu.
          const f = Array.from(panel.querySelectorAll<HTMLElement>("a[href],button:not([disabled])"));
          if (!f.length) return;
          const first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
      };
      document.addEventListener("keydown", onKey);
      return () => {
        document.removeEventListener("keydown", onKey);
        html.style.overflow = prevOverflow;
        html.style.paddingRight = "";
      };
    }

    // Closing: play it backwards, then unmount.
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      returnFocus.current = true;
      setVisible(false);
      setHover(null);
    };
    if (reduced) {
      run(panel, [{ opacity: 1 }, { opacity: 0 }], { duration: 160 }).finished.then(finish, finish);
    } else {
      links.forEach((l, i) => run(l, [{ transform: "none" }, { transform: "translateY(-110%)" }], { duration: 380, delay: i * 30, easing: "cubic-bezier(.55,0,.75,0)" }));
      rest.forEach((el) => run(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 200 }));
      const last =
        shape === "circle"
          ? run(panel, [{ clipPath: `circle(${r}px at ${x}px ${y}px)` }, { clipPath: `circle(0px at ${x}px ${y}px)` }], { duration: 600, delay: 220, easing: "cubic-bezier(.76,0,.24,1)" })
          : panels.map((p, i) => run(p, [{ transform: "none" }, { transform: "translateY(101%)" }], { duration: 550, delay: 220 + (PANELS - 1 - i) * 50, easing: "cubic-bezier(.76,0,.24,1)" }))[0];
      last.finished.then(finish, finish);
    }
    return () => anims.forEach((a) => a.cancel());
  }, [open, visible, shape, hide]);

  // Keep the circle centred on the button if the window resizes while open.
  useEffect(() => {
    if (!visible) return;
    const onResize = () => {
      measure();
      panelRef.current?.getAnimations().forEach((a) => a.finish());
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [visible]);

  const choose = (e: React.MouseEvent, item: MenuItem) => {
    const keepDefault = onNavigate?.(item);
    if (onNavigate && keepDefault !== false) e.preventDefault();
    hide();
  };

  const rect = origin.current.rect;
  const preview = hover != null ? items[hover]?.image : undefined;

  const overlay = visible ? (
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-ab-mo=""
      style={{ position: "fixed", inset: 0, zIndex, color: textColor }}
    >
      {shape === "circle" ? (
        <div className="ab-mo-bg" style={{ position: "absolute", inset: 0, background: color }} />
      ) : (
        <div className="ab-mo-bg" style={{ position: "absolute", inset: 0, display: "flex" }}>
          {Array.from({ length: PANELS }, (_, i) => (
            <div key={i} className="ab-mo-panel" style={{ flex: 1, background: color, marginRight: -1 }} />
          ))}
        </div>
      )}
      <button
        ref={closeRef}
        type="button"
        className={`ab-mo-close ab-mo-fade ${buttonClassName}`}
        aria-label={closeLabel}
        onClick={hide}
        style={{
          ...buttonStyle,
          position: "fixed",
          margin: 0,
          ...(rect ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : { right: 20, top: 20 }),
          color: textColor,
          borderColor: "currentColor",
        }}
      >
        <span className="ab-mo-icon" data-open="" aria-hidden="true"><i /><i /></span>
        <span>{closeLabel}</span>
      </button>
      <nav className="ab-mo-inner" aria-label={label}>
        <ul className="ab-mo-list" onMouseLeave={() => setHover(null)}>
          {items.map((it, i) => (
            <li key={it.href + i} className="ab-mo-row" data-dim={hover != null && hover !== i ? "" : undefined}>
              <a
                href={it.href}
                className={`ab-mo-link ${linkClassName}`}
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onClick={(e) => choose(e, it)}
              >
                <span>{it.label}</span>
                {it.meta ? <sup>{it.meta}</sup> : null}
              </a>
            </li>
          ))}
        </ul>
        <div className="ab-mo-preview ab-mo-fade" aria-hidden="true">
          {items.map((it, i) =>
            it.image ? <img key={i} src={it.image} alt="" data-on={preview && hover === i ? "" : undefined} /> : null,
          )}
        </div>
        {footer ? <div className="ab-mo-footer ab-mo-fade">{footer}</div> : null}
      </nav>
    </div>
  ) : null;

  return (
    <>
      <style href="animbits-menu-overlay" precedence="animbits">
        {`[data-ab-mo-btn],[data-ab-mo] .ab-mo-close{display:inline-flex;align-items:center;gap:10px;font:inherit;font-weight:600;cursor:pointer;background:none;border:0;color:inherit;padding:8px 4px}
[data-ab-mo] .ab-mo-close{justify-content:center;z-index:2}
.ab-mo-icon{position:relative;width:22px;height:12px;display:inline-block}
.ab-mo-icon i{position:absolute;left:0;right:0;height:2px;background:currentColor;border-radius:2px;transition:transform .45s cubic-bezier(.76,0,.24,1),top .45s cubic-bezier(.76,0,.24,1)}
.ab-mo-icon i:first-child{top:1px}.ab-mo-icon i:last-child{top:9px}
.ab-mo-icon[data-open] i:first-child{top:5px;transform:rotate(45deg);animation:ab-mo-a .5s cubic-bezier(.76,0,.24,1) .15s backwards}.ab-mo-icon[data-open] i:last-child{top:5px;transform:rotate(-45deg);animation:ab-mo-b .5s cubic-bezier(.76,0,.24,1) .15s backwards}
@keyframes ab-mo-a{from{top:1px;transform:none}}@keyframes ab-mo-b{from{top:9px;transform:none}}
[data-ab-mo] .ab-mo-inner{position:relative;height:100%;display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);grid-template-rows:1fr auto;gap:24px 48px;padding:clamp(88px,12vh,140px) clamp(20px,5vw,72px) clamp(24px,5vh,48px);box-sizing:border-box;overflow:auto}
[data-ab-mo] .ab-mo-list{list-style:none;margin:0;padding:0;align-self:center}
[data-ab-mo] .ab-mo-row{clip-path:inset(-.2em -1em -.15em -1em);transition:opacity .35s ease}
[data-ab-mo] .ab-mo-row[data-dim]{opacity:.35}
[data-ab-mo] .ab-mo-link{display:inline-flex;align-items:flex-start;gap:.3em;color:inherit;text-decoration:none;font-size:clamp(40px,7.5vw,104px);font-weight:800;line-height:1.08;padding:.02em 0;outline:none}
[data-ab-mo] .ab-mo-link:hover span,[data-ab-mo] .ab-mo-link:focus-visible span{transform:translateX(.12em)}
[data-ab-mo] .ab-mo-link span{display:inline-block;transition:transform .45s cubic-bezier(.22,1,.36,1)}
[data-ab-mo] .ab-mo-link:focus-visible span{text-decoration:underline;text-decoration-thickness:.06em;text-underline-offset:.12em}
[data-ab-mo] .ab-mo-link sup{font-size:.22em;font-weight:600;opacity:.6;margin-top:.5em}
[data-ab-mo] .ab-mo-preview{position:relative;align-self:center;aspect-ratio:4/5;max-height:62vh;width:100%;justify-self:end;max-width:420px}
[data-ab-mo] .ab-mo-preview img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:6px;clip-path:inset(100% 0 0 0);transition:clip-path .6s cubic-bezier(.76,0,.24,1)}
[data-ab-mo] .ab-mo-preview img[data-on]{clip-path:inset(0 0 0 0)}
[data-ab-mo] .ab-mo-footer{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:12px 32px;align-items:end;justify-content:space-between;font-size:15px;opacity:.85}
[data-ab-mo] .ab-mo-footer a{color:inherit}
@media (max-width:760px){[data-ab-mo] .ab-mo-inner{grid-template-columns:1fr}[data-ab-mo] .ab-mo-preview{display:none}}
@media (prefers-reduced-motion:reduce){.ab-mo-icon i{animation:none!important}.ab-mo-icon i,[data-ab-mo] .ab-mo-link,[data-ab-mo] .ab-mo-link span,[data-ab-mo] .ab-mo-preview img{transition:none}}`}
      </style>
      <button
        ref={btnRef}
        type="button"
        data-ab-mo-btn=""
        className={buttonClassName}
        style={{ ...buttonStyle, visibility: visible ? "hidden" : undefined }}
        aria-expanded={open}
        aria-controls={visible ? id : undefined}
        aria-haspopup="dialog"
        onClick={show}
      >
        <span className="ab-mo-icon" aria-hidden="true"><i /><i /></span>
        <span>{openLabel}</span>
      </button>
      {mounted && overlay ? createPortal(overlay, document.body) : null}
    </>
  );
}
