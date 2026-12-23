"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";

type Theme = "light" | "dark";

type ThemeToggleProps = {
  /** Attribute set on <html>: e.g. data-theme="dark". Use "class" to toggle a "dark" class instead. */
  attribute?: string;
  /** Where the choice is saved on this device. */
  storageKey?: string;
  /** How the new theme arrives: a circle growing from the button, or a plain crossfade. */
  transition?: "circle" | "fade" | "none";
  /** ms. */
  duration?: number;
  /** Icon size, px. */
  size?: number;
  onChange?: (theme: Theme) => void;
  /** Accessible names. */
  labels?: { toDark?: string; toLight?: string };
  className?: string;
  style?: CSSProperties;
};

const read = (attribute: string): Theme | null => {
  const d = document.documentElement;
  if (attribute === "class") return d.classList.contains("dark") ? "dark" : d.classList.contains("light") ? "light" : null;
  const v = d.getAttribute(attribute);
  return v === "dark" || v === "light" ? v : null;
};

/**
 * A light/dark switch. The new theme spreads across the page in a circle from the button
 * (using the browser's View Transitions), the sun turns into a moon, and the choice is remembered.
 * Starts from the saved choice or the system setting. Add `themeInitScript()` from "animbits/utils"
 * to <head> to avoid a flash of the wrong theme on load.
 */
export default function ThemeToggle({
  attribute = "data-theme",
  storageKey = "animbits-theme",
  transition = "circle",
  duration = 650,
  size = 22,
  onChange,
  labels = {},
  className = "",
  style,
}: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>("light");
  const ref = useRef<HTMLButtonElement>(null);
  const maskId = `ab-th-${useId().replace(/:/g, "")}`;

  const apply = (t: Theme) => {
    const d = document.documentElement;
    if (attribute === "class") {
      d.classList.toggle("dark", t === "dark");
      d.classList.toggle("light", t === "light");
    } else d.setAttribute(attribute, t);
    d.style.colorScheme = t;
  };

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {
      saved = null;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const t: Theme = saved === "dark" || saved === "light" ? saved : read(attribute) ?? (mq.matches ? "dark" : "light");
    setTheme(t);
    apply(t);
    // Follow the system setting until the visitor picks one.
    const onSys = () => {
      let s: string | null = null;
      try {
        s = localStorage.getItem(storageKey);
      } catch {
        s = null;
      }
      if (s) return;
      const nt: Theme = mq.matches ? "dark" : "light";
      setTheme(nt);
      apply(nt);
    };
    mq.addEventListener("change", onSys);
    return () => mq.removeEventListener("change", onSys);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attribute, storageKey]);

  const toggle = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const commit = () => {
      flushSync(() => setTheme(next));
      apply(next);
    };
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      /* storage blocked */
    }
    onChange?.(next);
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (transition === "none" || reduced || !doc.startViewTransition) return commit();
    const b = ref.current?.getBoundingClientRect();
    const x = b ? b.left + b.width / 2 : window.innerWidth / 2;
    const y = b ? b.top + b.height / 2 : 0;
    const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    document.documentElement.dataset.abThemeVt = transition;
    const vt = doc.startViewTransition(commit);
    vt.ready
      .then(() => {
        if (transition !== "circle") return;
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" },
        );
      })
      .catch(() => {});
    (vt as unknown as { finished?: Promise<void> }).finished?.finally(() => delete document.documentElement.dataset.abThemeVt);
  };

  const dark = theme === "dark";
  return (
    <button
      ref={ref}
      type="button"
      data-ab-theme=""
      data-dark={dark ? "" : undefined}
      aria-label={dark ? labels.toLight ?? "Switch to light theme" : labels.toDark ?? "Switch to dark theme"}
      aria-pressed={dark}
      onClick={toggle}
      className={className}
      style={{ display: "inline-grid", placeItems: "center", width: size + 22, height: size + 22, borderRadius: "50%", border: 0, background: "none", color: "inherit", cursor: "pointer", ...style }}
    >
      <style href="animbits-theme-toggle" precedence="animbits">
        {`html[data-ab-theme-vt]::view-transition-old(root),html[data-ab-theme-vt]::view-transition-new(root){animation:none;mix-blend-mode:normal}
html[data-ab-theme-vt=fade]::view-transition-new(root){animation:ab-theme-fade .45s ease both}
@keyframes ab-theme-fade{from{opacity:0}}
[data-ab-theme] svg{overflow:visible}
[data-ab-theme] .ab-th-sun{transform-origin:12px 12px;transition:transform .6s cubic-bezier(.65,0,.35,1)}
[data-ab-theme] .ab-th-rays{transform-origin:12px 12px;transition:transform .6s cubic-bezier(.65,0,.35,1),opacity .3s}
[data-ab-theme] .ab-th-bite{transition:transform .6s cubic-bezier(.65,0,.35,1)}
[data-ab-theme][data-dark] .ab-th-sun{transform:rotate(40deg) scale(1.55)}
[data-ab-theme][data-dark] .ab-th-rays{transform:rotate(90deg) scale(.4);opacity:0}
[data-ab-theme][data-dark] .ab-th-bite{transform:translate(-7px,5px)}
[data-ab-theme]:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media (prefers-reduced-motion:reduce){[data-ab-theme] .ab-th-sun,[data-ab-theme] .ab-th-rays,[data-ab-theme] .ab-th-bite{transition:none}}`}
      </style>
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
        <mask id={maskId}>
          <rect x="-4" y="-4" width="32" height="32" fill="#fff" />
          <circle className="ab-th-bite" cx="23" cy="2" r="6" fill="#000" />
        </mask>
        <g className="ab-th-sun" mask={`url(#${maskId})`}>
          <circle cx="12" cy="12" r="5" fill="currentColor" />
        </g>
        <g className="ab-th-rays" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i * Math.PI) / 4;
            return <line key={i} x1={12 + Math.cos(a) * 8} y1={12 + Math.sin(a) * 8} x2={12 + Math.cos(a) * 10} y2={12 + Math.sin(a) * 10} />;
          })}
        </g>
      </svg>
    </button>
  );
}
