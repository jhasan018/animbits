"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LogoMark, logoCss, logoVars, srCss, type Logo, type LogoMono, type LogoTone } from "./lib/logos";

export type ShowcaseLogo = Omit<Logo, "href"> & {
  /** A short quote from the client. */
  quote?: ReactNode;
  /** Who said it, and their role. */
  person?: string;
  role?: string;
  /** One result, e.g. { value: "+38%", label: "online sales in 6 months" }. */
  stat?: { value: string; label: string };
  /** What you did for them, e.g. "Brand, website". */
  tag?: string;
  /** Link to the case study. */
  href?: string;
  /** Text for that link. */
  linkLabel?: string;
};

type LogoShowcaseProps = {
  logos: ShowcaseLogo[];
  /** Columns on wide screens. */
  columns?: number;
  /** Columns on narrow screens. */
  mobileColumns?: number;
  /** Height of each cell. Any CSS length. */
  cellHeight?: string;
  logoHeight?: number;
  logoMaxWidth?: number;
  /** When logos show their colours. With "hover", the open one is in colour. */
  color?: LogoTone;
  mono?: LogoMono;
  /** Colour of the stat and link. */
  accent?: string;
  /** Default text for case study links. */
  linkLabel?: string;
  /** Accessible name of the grid. */
  label?: string;
  className?: string;
  style?: CSSProperties;
  /** Class for the card, to match your site. */
  cardClassName?: string;
};

/**
 * A grid of client logos where each opens a small card: a result, a quote and a link to the case study.
 * Hover or focus opens it on desktop, tap on phones; the other logos dim while one is open.
 */
export default function LogoShowcase({
  logos,
  columns = 4,
  mobileColumns = 2,
  cellHeight = "128px",
  logoHeight = 40,
  logoMaxWidth = 160,
  color = "hover",
  mono = "grey",
  accent = "#f2b705",
  linkLabel = "Read the case study",
  label = "Clients",
  className = "",
  style,
  cardClassName = "",
}: LogoShowcaseProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const gridRef = useRef<HTMLUListElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [pinned, setPinned] = useState(false);
  const [place, setPlace] = useState<{ left: number; top: number; below: boolean; arrow: number; width: number } | null>(null);
  const closeTimer = useRef(0);
  const lastRect = useRef<DOMRect | null>(null);
  const quietFocus = useRef(false);

  const hasCard = (l: ShowcaseLogo) => !!(l.quote || l.stat || l.href);
  const show = (i: number) => {
    clearTimeout(closeTimer.current);
    setOpen(hasCard(logos[i]) ? i : null);
  };
  const hideSoon = () => {
    if (pinned) return;
    clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(null), 160);
  };
  const close = () => {
    clearTimeout(closeTimer.current);
    setOpen(null);
    setPinned(false);
  };
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  // Place the card under the open cell (or above it near the bottom of the screen), inside the grid.
  useLayoutEffect(() => {
    if (open == null) {
      setPlace(null);
      return;
    }
    const grid = gridRef.current, cell = grid?.children[open] as HTMLElement | undefined;
    if (!grid || !cell) return;
    const g = grid.getBoundingClientRect(), c = cell.getBoundingClientRect();
    const width = Math.min(340, g.width - 16);
    const cx = c.left - g.left + c.width / 2;
    const left = Math.max(8, Math.min(g.width - width - 8, cx - width / 2));
    const cardH = cardRef.current?.offsetHeight ?? 220;
    const below = c.bottom + cardH + 16 < window.innerHeight || c.top - cardH - 16 < 0;
    const top = below ? c.bottom - g.top - 10 : c.top - g.top + 10 - cardH;
    setPlace({ left, top, below, arrow: Math.max(18, Math.min(width - 18, cx - left)), width });
  }, [open]);

  // Glide from the last card position to the new one (or grow in when opening).
  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card || !place) {
      lastRect.current = null;
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = card.getBoundingClientRect();
    const prev = lastRect.current;
    lastRect.current = now;
    if (reduced) return;
    if (prev) {
      card.animate(
        [{ transform: `translate(${prev.left - now.left}px, ${prev.top - now.top}px)` }, { transform: "none" }],
        { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    } else {
      card.animate(
        [
          { opacity: 0, transform: `translateY(${place.below ? -8 : 8}px) scale(.96)` },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    }
  }, [place]);

  // Close on Escape and on outside taps.
  useEffect(() => {
    if (open == null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const btn = gridRef.current?.children[open]?.querySelector("button");
      close();
      // Return focus to the logo without opening its card again.
      quietFocus.current = true;
      (btn as HTMLButtonElement | undefined)?.focus();
      quietFocus.current = false;
    };
    const tap = (e: PointerEvent) => {
      if (!gridRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", tap);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", tap);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const active = open == null ? null : logos[open];
  return (
    <div
      className={className}
      data-ab-lsc=""
      data-mono={color === "always" ? undefined : mono}
      style={{
        ...logoVars(logoHeight, logoMaxWidth),
        ["--ab-lsc-cols" as string]: columns,
        ["--ab-lsc-mcols" as string]: mobileColumns,
        ["--ab-lsc-h" as string]: cellHeight,
        ["--ab-lsc-accent" as string]: accent,
        ...style,
      }}
    >
      <style href="animbits-logo-showcase" precedence="animbits">
        {`[data-ab-lsc] .ab-lsc-grid{position:relative;list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--ab-lsc-cols),minmax(0,1fr));border-top:1px solid rgba(127,127,127,.22);border-left:1px solid rgba(127,127,127,.22)}
[data-ab-lsc] .ab-lsc-grid>li{border-right:1px solid rgba(127,127,127,.22);border-bottom:1px solid rgba(127,127,127,.22)}
[data-ab-lsc] .ab-lsc-cell{all:unset;box-sizing:border-box;position:relative;display:grid;place-items:center;width:100%;height:var(--ab-lsc-h);padding:16px;cursor:pointer;transition:background .3s ease,opacity .35s ease}
[data-ab-lsc] .ab-lsc-cell[data-plain]{cursor:default}
[data-ab-lsc] .ab-lsc-cell:focus-visible{outline:2px solid currentColor;outline-offset:-4px}
[data-ab-lsc] .ab-lsc-cell[aria-expanded=true]{background:rgba(127,127,127,.08)}
[data-ab-lsc] .ab-lsc-grid[data-active] .ab-lsc-cell:not([aria-expanded=true]){opacity:.32}
[data-ab-lsc] .ab-lsc-tag{position:absolute;left:12px;bottom:10px;font-size:11px;opacity:0;transition:opacity .3s ease;letter-spacing:.02em}
[data-ab-lsc] .ab-lsc-cell[aria-expanded=true] .ab-lsc-tag{opacity:.7}
[data-ab-lsc] .ab-lsc-card{position:absolute;z-index:20;box-sizing:border-box;padding:20px 20px 18px;border-radius:16px;background:#fff;color:#111;box-shadow:0 18px 50px rgba(0,0,0,.28);font-size:14px;line-height:1.45}
[data-ab-lsc] .ab-lsc-card::before{content:"";position:absolute;left:var(--ab-lsc-arrow);width:14px;height:14px;margin-left:-7px;background:inherit;transform:rotate(45deg);border-radius:3px}
[data-ab-lsc] .ab-lsc-card[data-below]::before{top:-6px}
[data-ab-lsc] .ab-lsc-card:not([data-below])::before{bottom:-6px}
[data-ab-lsc] .ab-lsc-card:not([data-below]){transform-origin:50% 100%}
[data-ab-lsc] .ab-lsc-stat{display:flex;align-items:baseline;gap:10px;margin-bottom:10px}
[data-ab-lsc] .ab-lsc-stat b{font-size:34px;line-height:1;font-weight:800;color:var(--ab-lsc-accent);letter-spacing:-.02em}
[data-ab-lsc] .ab-lsc-stat span{font-size:13px;color:#555}
[data-ab-lsc] .ab-lsc-card blockquote{margin:0;font-size:15px}
[data-ab-lsc] .ab-lsc-card figcaption{margin-top:8px;font-size:12.5px;color:#666}
[data-ab-lsc] .ab-lsc-card a{display:inline-block;margin-top:14px;font-weight:700;font-size:13px;color:#111;text-decoration:none;border-bottom:2px solid var(--ab-lsc-accent);padding-bottom:1px}
[data-ab-lsc] .ab-lsc-card a:focus-visible{outline:2px solid #111;outline-offset:3px}
@media (max-width:640px){[data-ab-lsc] .ab-lsc-grid{grid-template-columns:repeat(var(--ab-lsc-mcols),minmax(0,1fr))}}
@media (prefers-reduced-motion:reduce){[data-ab-lsc] .ab-lsc-cell,[data-ab-lsc] .ab-lsc-tag{transition:none}}
${logoCss("[data-ab-lsc]")}
${srCss("[data-ab-lsc]")}`}
      </style>
      <ul
        ref={gridRef}
        className="ab-lsc-grid"
        aria-label={label}
        data-active={active ? "" : undefined}
        onPointerLeave={(e) => e.pointerType === "mouse" && hideSoon()}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) close();
        }}
      >
        {logos.map((l, i) => {
          const card = hasCard(l);
          const on = open === i;
          return (
            <li key={`${l.name}-${i}`} data-tone={color} data-on={on ? "" : undefined}>
              <button
                type="button"
                className="ab-lsc-cell"
                data-plain={card ? undefined : ""}
                aria-expanded={card ? on : undefined}
                aria-controls={card && on ? `${uid}-card` : undefined}
                onPointerEnter={(e) => e.pointerType === "mouse" && !pinned && show(i)}
                onFocus={() => !pinned && !quietFocus.current && show(i)}
                onClick={() => {
                  if (!card) return;
                  if (on && pinned) close();
                  else {
                    show(i);
                    setPinned(true);
                  }
                }}
              >
                <LogoMark logo={{ name: l.name, src: l.src, node: l.node }} />
                {l.tag ? <span className="ab-lsc-tag" aria-hidden="true">{l.tag}</span> : null}
              </button>
              {on && active ? (
                <div
                  ref={cardRef}
                  id={`${uid}-card`}
                  role="region"
                  aria-label={l.name}
                  className={`ab-lsc-card ${cardClassName}`}
                  data-below={place?.below !== false ? "" : undefined}
                  onPointerEnter={() => clearTimeout(closeTimer.current)}
                  style={{
                    left: place?.left ?? 0,
                    top: place?.top ?? 0,
                    width: place?.width ?? 320,
                    visibility: place ? "visible" : "hidden",
                    ["--ab-lsc-arrow" as string]: `${place?.arrow ?? 40}px`,
                  }}
                >
                  {l.stat ? (
                    <div className="ab-lsc-stat">
                      <b>{l.stat.value}</b>
                      <span>{l.stat.label}</span>
                    </div>
                  ) : null}
                  {l.quote ? (
                    <figure style={{ margin: 0 }}>
                      <blockquote>{l.quote}</blockquote>
                      {l.person ? (
                        <figcaption>
                          {l.person}
                          {l.role ? `, ${l.role}` : ""}
                        </figcaption>
                      ) : null}
                    </figure>
                  ) : null}
                  {l.href ? <a href={l.href}>{l.linkLabel ?? linkLabel}</a> : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
