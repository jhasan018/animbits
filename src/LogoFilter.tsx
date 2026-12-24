"use client";

import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { LogoMark, logoCss, logoVars, srCss, type Logo, type LogoMono, type LogoTone } from "./lib/logos";

export type FilterLogo = Logo & {
  /** One category or several, e.g. "Banking" or ["Retail", "Food"]. */
  category: string | string[];
};

type LogoFilterProps = {
  logos: FilterLogo[];
  /** Tab order. Defaults to the categories in the order they first appear. */
  categories?: string[];
  /** The first tab, showing everyone. Set to null to leave it out. */
  allLabel?: string | null;
  columns?: number;
  mobileColumns?: number;
  /** Height of each cell. Any CSS length. */
  cellHeight?: string;
  logoHeight?: number;
  logoMaxWidth?: number;
  color?: LogoTone;
  mono?: LogoMono;
  /** Colour of the selected tab. */
  accent?: string;
  /** The count line, e.g. (n, tab) => `${n} clients in ${tab}`. Return null to hide it. */
  countLabel?: ((n: number, category: string) => string) | null;
  /** Accessible name of the logo list. */
  label?: string;
  className?: string;
  style?: CSSProperties;
};

const cats = (l: FilterLogo) => (Array.isArray(l.category) ? l.category : [l.category]);

/**
 * Client logos with category tabs. Switching tabs moves logos into their new places instead of jumping:
 * the ones that stay glide, new ones grow in, and the rest fade out.
 */
export default function LogoFilter({
  logos,
  categories,
  allLabel = "All",
  columns = 5,
  mobileColumns = 3,
  cellHeight = "112px",
  logoHeight = 34,
  logoMaxWidth = 150,
  color = "hover",
  mono = "grey",
  accent = "#f2b705",
  countLabel = (n) => `${n} ${n === 1 ? "client" : "clients"}`,
  label = "Clients",
  className = "",
  style,
}: LogoFilterProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const tabs = useMemo(() => {
    const found: string[] = [];
    logos.forEach((l) => cats(l).forEach((c) => !found.includes(c) && found.push(c)));
    const order = categories ? [...categories, ...found.filter((c) => !categories.includes(c))] : found;
    return allLabel ? [allLabel, ...order] : order;
  }, [logos, categories, allLabel]);
  const [tab, setTab] = useState(tabs[0]);
  const shown = logos.filter((l) => tab === allLabel || cats(l).includes(tab));

  const listRef = useRef<HTMLUListElement>(null);
  const snap = useRef<{ rects: Map<string, DOMRect>; nodes: Map<string, HTMLElement>; box: DOMRect; height: number } | null>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const choose = (t: string) => {
    if (t === tab) return;
    const list = listRef.current;
    if (list) {
      const rects = new Map<string, DOMRect>(), nodes = new Map<string, HTMLElement>();
      list.querySelectorAll<HTMLElement>(":scope > li").forEach((li) => {
        rects.set(li.dataset.key!, li.getBoundingClientRect());
        nodes.set(li.dataset.key!, li);
      });
      snap.current = { rects, nodes, box: list.getBoundingClientRect(), height: list.offsetHeight };
    }
    setTab(t);
  };

  // FLIP: glide the logos that stay, grow in the new ones, fade out ghosts of the ones that left.
  useLayoutEffect(() => {
    const list = listRef.current, s = snap.current;
    snap.current = null;
    if (!list || !s || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ease = "cubic-bezier(.22,1,.36,1)";
    const box = list.getBoundingClientRect();
    const now = new Set<string>();
    list.querySelectorAll<HTMLElement>(":scope > li").forEach((li, i) => {
      const key = li.dataset.key!;
      now.add(key);
      const r = li.getBoundingClientRect(), p = s.rects.get(key);
      if (p) {
        const dx = p.left - r.left, dy = p.top - r.top;
        if (dx || dy) li.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], { duration: 520, easing: ease });
      } else {
        li.animate([{ opacity: 0, transform: "scale(.85)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 120 + i * 18, easing: ease, fill: "backwards" });
      }
    });
    s.rects.forEach((p, key) => {
      if (now.has(key)) return;
      const ghost = s.nodes.get(key)!.cloneNode(true) as HTMLElement;
      ghost.setAttribute("aria-hidden", "true");
      ghost.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
      Object.assign(ghost.style, { position: "absolute", left: `${p.left - box.left}px`, top: `${p.top - box.top}px`, width: `${p.width}px`, height: `${p.height}px`, margin: "0", pointerEvents: "none" });
      list.appendChild(ghost);
      ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(.85)" }], { duration: 260, easing: "ease-in", fill: "forwards" }).finished.then(() => ghost.remove(), () => ghost.remove());
    });
    const h = list.offsetHeight;
    if (h !== s.height) list.animate([{ height: `${s.height}px` }, { height: `${h}px` }], { duration: 520, easing: ease });
  }, [tab]);

  // Slide the highlight under the selected tab.
  useLayoutEffect(() => {
    const pill = pillRef.current, btn = tabRefs.current[tabs.indexOf(tab)];
    if (!pill || !btn) return;
    pill.style.width = `${btn.offsetWidth}px`;
    pill.style.transform = `translateX(${btn.offsetLeft}px)`;
  }, [tab, tabs]);

  const count = countLabel ? countLabel(shown.length, tab) : null;
  return (
    <div
      className={className}
      data-ab-lf=""
      data-mono={color === "always" ? undefined : mono}
      style={{ ...logoVars(logoHeight, logoMaxWidth), ["--ab-lf-cols" as string]: columns, ["--ab-lf-mcols" as string]: mobileColumns, ["--ab-lf-h" as string]: cellHeight, ["--ab-lf-accent" as string]: accent, ...style }}
    >
      <style href="animbits-logo-filter" precedence="animbits">
        {`[data-ab-lf]{min-width:0;max-width:100%}
[data-ab-lf] .ab-lf-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 20px;margin-bottom:18px}
[data-ab-lf] .ab-lf-tabs{position:relative;display:flex;min-width:0;flex:0 1 auto;gap:2px;padding:4px;border-radius:99px;background:rgba(127,127,127,.12);overflow-x:auto;scrollbar-width:none;max-width:100%}
[data-ab-lf] .ab-lf-tabs::-webkit-scrollbar{display:none}
[data-ab-lf] .ab-lf-pill{position:absolute;left:0;top:4px;bottom:4px;border-radius:99px;background:var(--ab-lf-accent);transition:transform .45s cubic-bezier(.22,1,.36,1),width .45s cubic-bezier(.22,1,.36,1)}
[data-ab-lf] .ab-lf-tab{all:unset;position:relative;z-index:1;flex:none;padding:8px 16px;border-radius:99px;font-size:14px;font-weight:600;cursor:pointer;white-space:nowrap;transition:color .3s}
[data-ab-lf] .ab-lf-tab[aria-pressed=true]{color:#111}
[data-ab-lf] .ab-lf-tab:focus-visible{outline:2px solid currentColor;outline-offset:2px}
[data-ab-lf] .ab-lf-count{font-size:14px;opacity:.7;font-variant-numeric:tabular-nums}
[data-ab-lf] .ab-lf-list{position:relative;list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(var(--ab-lf-cols),minmax(0,1fr));gap:10px;overflow:hidden}
[data-ab-lf] .ab-lf-list>li{display:grid;place-items:center;height:var(--ab-lf-h);padding:12px;border-radius:14px;background:rgba(127,127,127,.07);border:1px solid rgba(127,127,127,.14);box-sizing:border-box}
@media (max-width:640px){[data-ab-lf] .ab-lf-list{grid-template-columns:repeat(var(--ab-lf-mcols),minmax(0,1fr))}[data-ab-lf] .ab-lf-tab{padding:7px 13px;font-size:13px}}
@media (prefers-reduced-motion:reduce){[data-ab-lf] .ab-lf-pill,[data-ab-lf] .ab-lf-tab{transition:none}}
${logoCss("[data-ab-lf]")}
${srCss("[data-ab-lf]")}`}
      </style>
      <div className="ab-lf-bar">
        <div className="ab-lf-tabs" role="group" aria-label="Filter by industry">
          <span ref={pillRef} className="ab-lf-pill" aria-hidden="true" />
          {tabs.map((t, i) => (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              className="ab-lf-tab"
              aria-pressed={t === tab}
              aria-controls={`${uid}-list`}
              onClick={() => choose(t)}
            >
              {t}
            </button>
          ))}
        </div>
        {count ? (
          <p className="ab-lf-count" aria-live="polite" style={{ margin: 0 }}>
            {count}
          </p>
        ) : null}
      </div>
      <ul ref={listRef} id={`${uid}-list`} className="ab-lf-list" aria-label={`${label}: ${tab}`}>
        {shown.map((l) => (
          <li key={l.name} data-key={l.name} data-tone={color}>
            <LogoMark logo={l} />
          </li>
        ))}
      </ul>
    </div>
  );
}
