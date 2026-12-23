"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type AccordionItem = {
  title: ReactNode;
  content: ReactNode;
};

type AccordionProps = {
  items: AccordionItem[];
  /** Only one answer open at a time. */
  single?: boolean;
  /** Indexes open at the start. */
  defaultOpen?: number[];
  /** ms. */
  duration?: number;
  /** Icon at the end of each question: a plus that turns into a cross, or a chevron that flips. */
  icon?: "plus" | "chevron" | "none";
  className?: string;
  style?: CSSProperties;
  /** Class for each question row. */
  titleClassName?: string;
  /** Class for each answer. */
  contentClassName?: string;
  /** Color of the lines between items. */
  lineColor?: string;
};

/**
 * A question-and-answer list (FAQ) whose answers open with a smooth height change.
 * Built on native <details>, so it works without JavaScript, the browser's find-in-page opens
 * the right answer, and keyboards and screen readers get the standard behavior.
 */
export default function Accordion({
  items,
  single = false,
  defaultOpen = [],
  duration = 450,
  icon = "plus",
  className = "",
  style,
  titleClassName = "",
  contentClassName = "",
  lineColor = "rgba(127,127,127,.3)",
}: AccordionProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const list = Array.from(root.querySelectorAll<HTMLDetailsElement>(":scope > details"));
    const anims = new Map<HTMLDetailsElement, Animation>();

    const animate = (d: HTMLDetailsElement, open: boolean) => {
      const body = d.querySelector<HTMLElement>(".ab-acc-body");
      if (!body) return;
      anims.get(d)?.cancel();
      if (reduced) {
        d.open = open;
        return;
      }
      if (open) {
        d.open = true;
        d.dataset.opening = "";
        const h = body.scrollHeight;
        const a = body.animate([{ height: "0px", opacity: 0 }, { height: `${h}px`, opacity: 1 }], { duration, easing: "cubic-bezier(.22,1,.36,1)" });
        anims.set(d, a);
        a.onfinish = a.oncancel = () => delete d.dataset.opening;
      } else {
        d.dataset.closing = "";
        const h = body.offsetHeight;
        const a = body.animate([{ height: `${h}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: duration * 0.8, easing: "cubic-bezier(.65,0,.35,1)" });
        anims.set(d, a);
        a.onfinish = () => {
          d.open = false;
          delete d.dataset.closing;
        };
        a.oncancel = () => delete d.dataset.closing;
      }
    };

    const onClick = (e: MouseEvent) => {
      const summary = (e.target as Element).closest("summary");
      if (!summary || summary.parentElement?.parentElement !== root) return;
      e.preventDefault();
      const d = summary.parentElement as HTMLDetailsElement;
      const opening = !d.open || d.dataset.closing !== undefined;
      if (opening && single) list.forEach((o) => o !== d && o.open && animate(o, false));
      animate(d, opening);
    };
    // Find-in-page and other code can open an item directly; keep "single" true then too.
    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement;
      if (single && d.open && d.dataset.opening === undefined) list.forEach((o) => o !== d && o.open && (o.open = false));
    };
    root.addEventListener("click", onClick);
    list.forEach((d) => d.addEventListener("toggle", onToggle));
    return () => {
      root.removeEventListener("click", onClick);
      list.forEach((d) => d.removeEventListener("toggle", onToggle));
      anims.forEach((a) => a.cancel());
    };
  }, [items.length, single, duration]);

  return (
    <div ref={rootRef} className={className} data-ab-acc="" style={{ ["--ab-acc-line" as string]: lineColor, ...style }}>
      <style href="animbits-accordion" precedence="animbits">
        {`[data-ab-acc]>details{border-bottom:1px solid var(--ab-acc-line)}
[data-ab-acc]>details:first-of-type{border-top:1px solid var(--ab-acc-line)}
[data-ab-acc] summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:16px;cursor:pointer;padding:20px 0;font-weight:700}
[data-ab-acc] summary::-webkit-details-marker{display:none}
[data-ab-acc] summary:focus-visible{outline:2px solid currentColor;outline-offset:4px;border-radius:4px}
[data-ab-acc] .ab-acc-body{overflow:hidden}
[data-ab-acc] .ab-acc-inner{padding:0 0 22px}
[data-ab-acc] .ab-acc-icon{position:relative;flex:none;width:18px;height:18px;transition:transform .45s cubic-bezier(.65,0,.35,1)}
[data-ab-acc] .ab-acc-plus i{position:absolute;left:0;top:50%;width:100%;height:2px;margin-top:-1px;background:currentColor;border-radius:2px;transition:transform .45s cubic-bezier(.65,0,.35,1)}
[data-ab-acc] .ab-acc-plus i+i{transform:rotate(90deg)}
[data-ab-acc] details[open]:not([data-closing]) .ab-acc-plus{transform:rotate(45deg)}
[data-ab-acc] .ab-acc-chev svg{display:block}
[data-ab-acc] details[open]:not([data-closing]) .ab-acc-chev{transform:rotate(180deg)}
[data-ab-acc] summary:hover .ab-acc-title{opacity:.75}
@media (prefers-reduced-motion:reduce){[data-ab-acc] .ab-acc-icon,[data-ab-acc] .ab-acc-plus i{transition:none}}`}
      </style>
      {items.map((it, i) => (
        <details key={i} open={defaultOpen.includes(i) || undefined}>
          <summary className={titleClassName}>
            <span className="ab-acc-title">{it.title}</span>
            {icon === "plus" ? (
              <span className="ab-acc-icon ab-acc-plus" aria-hidden="true"><i /><i /></span>
            ) : icon === "chevron" ? (
              <span className="ab-acc-icon ab-acc-chev" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
              </span>
            ) : null}
          </summary>
          <div className="ab-acc-body">
            <div className={`ab-acc-inner ${contentClassName}`}>{it.content}</div>
          </div>
        </details>
      ))}
    </div>
  );
}
