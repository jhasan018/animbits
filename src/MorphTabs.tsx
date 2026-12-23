"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type TabItem = {
  label: ReactNode;
  content: ReactNode;
};

type MorphTabsProps = {
  tabs: TabItem[];
  defaultIndex?: number;
  /** Controlled index. */
  index?: number;
  onChange?: (index: number) => void;
  /** "pill": a filled pill slides behind the active tab. "underline": a line slides under it. */
  variant?: "pill" | "underline";
  /** Color of the pill or line. */
  indicatorColor?: string;
  /** Text color of the active tab (pill variant). */
  activeTextColor?: string;
  className?: string;
  style?: CSSProperties;
  /** Class for the row of tabs. */
  listClassName?: string;
  /** Class for each tab button. */
  tabClassName?: string;
  /** Animate the panel's height when switching. */
  animateHeight?: boolean;
  /** Accessible name of the tab list. */
  label?: string;
};

/**
 * Tabs with a highlight that slides to the chosen tab, and content that slides in from the
 * direction you moved while the box resizes smoothly. Full keyboard support (arrow keys, Home, End).
 */
export default function MorphTabs({
  tabs,
  defaultIndex = 0,
  index: controlled,
  onChange,
  variant = "pill",
  indicatorColor = "currentColor",
  activeTextColor = "#fff",
  className = "",
  style,
  listClassName = "",
  tabClassName = "",
  animateHeight = true,
  label = "Tabs",
}: MorphTabsProps) {
  const [inner, setInner] = useState(defaultIndex);
  const active = controlled ?? inner;
  const prev = useRef(active);
  const listRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const firstPaint = useRef(true);

  const select = (i: number, focus = false) => {
    if (i === active) return;
    if (controlled == null) setInner(i);
    onChange?.(i);
    if (focus) btns.current[i]?.focus();
  };

  // Slide the indicator under the active tab.
  const moveIndicator = () => {
    const b = btns.current[active], ind = indRef.current, list = listRef.current;
    if (!b || !ind || !list) return;
    const lr = list.getBoundingClientRect(), br = b.getBoundingClientRect();
    ind.style.width = `${br.width}px`;
    ind.style.transform = `translateX(${br.left - lr.left + list.scrollLeft}px)`;
    if (variant === "pill") {
      ind.style.height = `${br.height}px`;
      ind.style.top = `${br.top - lr.top}px`;
    }
  };

  useLayoutEffect(() => {
    const ind = indRef.current;
    if (ind && firstPaint.current) ind.style.transition = "none";
    moveIndicator();
    if (ind && firstPaint.current) {
      void ind.offsetWidth;
      ind.style.transition = "";
    }
    firstPaint.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, variant, tabs.length]);

  useEffect(() => {
    const ro = new ResizeObserver(moveIndicator);
    if (listRef.current) ro.observe(listRef.current);
    document.fonts?.ready.then(moveIndicator);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Panel: slide in from the side we moved toward; the box follows the new height.
  const lastHeight = useRef(0);
  useLayoutEffect(() => {
    const panel = panelRef.current, box = boxRef.current;
    if (!panel || !box) return;
    const from = prev.current;
    prev.current = active;
    const h = panel.offsetHeight;
    if (from === active) {
      lastHeight.current = h;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      lastHeight.current = h;
      return;
    }
    const dir = active > from ? 1 : -1;
    panel.animate(
      [{ opacity: 0, transform: `translateX(${dir * 40}px)` }, { opacity: 1, transform: "none" }],
      { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" },
    );
    if (animateHeight && lastHeight.current && lastHeight.current !== h) {
      box.animate([{ height: `${lastHeight.current}px` }, { height: `${h}px` }], { duration: 400, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    lastHeight.current = h;
  }, [active, animateHeight]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length;
    let next = -1;
    if (e.key === "ArrowRight") next = (i + 1) % n;
    else if (e.key === "ArrowLeft") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next < 0) return;
    e.preventDefault();
    select(next, true);
  };

  return (
    <div className={className} data-ab-tabs="" data-variant={variant} style={style}>
      <style href="animbits-morph-tabs" precedence="animbits">
        {`[data-ab-tabs] .ab-tabs-list{position:relative;display:inline-flex;gap:4px;max-width:100%;overflow-x:auto;scrollbar-width:none}
[data-ab-tabs] .ab-tabs-list::-webkit-scrollbar{display:none}
[data-ab-tabs] .ab-tabs-tab{position:relative;z-index:1;flex:none;font:inherit;font-weight:600;border:0;background:none;color:inherit;cursor:pointer;padding:10px 18px;border-radius:999px;transition:color .35s ease;white-space:nowrap}
[data-ab-tabs] .ab-tabs-tab:focus-visible{outline:2px solid currentColor;outline-offset:2px}
[data-ab-tabs][data-variant=pill] .ab-tabs-tab[aria-selected=true]{color:var(--ab-tabs-on)}
[data-ab-tabs][data-variant=underline] .ab-tabs-tab{border-radius:4px;padding:10px 4px;margin-right:20px}
[data-ab-tabs][data-variant=underline] .ab-tabs-tab[aria-selected=false]{opacity:.6}
[data-ab-tabs] .ab-tabs-ind{position:absolute;left:0;top:0;z-index:0;background:var(--ab-tabs-ind);border-radius:999px;transition:transform .5s cubic-bezier(.65,0,.35,1),width .5s cubic-bezier(.65,0,.35,1);pointer-events:none}
[data-ab-tabs][data-variant=underline] .ab-tabs-ind{top:auto;bottom:0;height:2px}
[data-ab-tabs] .ab-tabs-box{overflow:hidden}
@media (prefers-reduced-motion:reduce){[data-ab-tabs] .ab-tabs-ind,[data-ab-tabs] .ab-tabs-tab{transition:none}}`}
      </style>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        className={`ab-tabs-list ${listClassName}`}
        style={{ ["--ab-tabs-ind" as string]: indicatorColor, ["--ab-tabs-on" as string]: activeTextColor }}
      >
        <span ref={indRef} className="ab-tabs-ind" aria-hidden="true" />
        {tabs.map((t, i) => (
          <button
            key={i}
            ref={(el) => {
              btns.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-t${i}`}
            aria-selected={i === active}
            aria-controls={`${id}-p`}
            tabIndex={i === active ? 0 : -1}
            className={`ab-tabs-tab ${tabClassName}`}
            onClick={() => select(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div ref={boxRef} className="ab-tabs-box">
        <div ref={panelRef} key={active} role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${active}`} tabIndex={0}>
          {tabs[active]?.content}
        </div>
      </div>
    </div>
  );
}
