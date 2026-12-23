"use client";

import { createElement, type CSSProperties, type ElementType, type ComponentPropsWithoutRef } from "react";
import { splitGraphemes } from "./lib/segment";

type TextRollOwnProps<T extends ElementType> = {
  /** The text. Only plain text rolls. */
  children: string;
  /** Element to render: "a", "button", "span"… */
  as?: T;
  /** Delay between letters, in ms. */
  stagger?: number;
  /** Duration of one letter's roll, in ms. */
  duration?: number;
  /** Which way the letters roll. */
  direction?: "up" | "down";
  /**
   * What starts the roll: hovering this element ("self"), or hovering its parent ("parent"),
   * which is handy when the text sits inside a bigger link or card.
   */
  hoverOn?: "self" | "parent";
  /** Color of the rolled-in copy. Defaults to the text color. */
  hoverColor?: string;
  className?: string;
  style?: CSSProperties;
};

type TextRollProps<T extends ElementType> = TextRollOwnProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof TextRollOwnProps<T>>;

const CSS = `[data-ab-roll]{--ab-roll-h:1.3em}
[data-ab-roll] .ab-roll-w{display:inline-block;white-space:nowrap}
[data-ab-roll] .ab-roll-c{display:inline-block;height:var(--ab-roll-h);line-height:var(--ab-roll-h);overflow:hidden;vertical-align:bottom}
[data-ab-roll] .ab-roll-c>span{display:inline-block;text-shadow:0 var(--ab-roll-dir,var(--ab-roll-h)) 0 var(--ab-roll-col,currentColor);transition:transform var(--ab-roll-d,450ms) cubic-bezier(.65,0,.25,1) calc(var(--i) * var(--ab-roll-s,25ms))}
[data-ab-roll][data-down] .ab-roll-c>span{--ab-roll-dir:calc(var(--ab-roll-h) * -1)}
[data-ab-roll][data-on=self]:hover .ab-roll-c>span,[data-ab-roll][data-on=self]:focus-visible .ab-roll-c>span,
:hover>[data-ab-roll][data-on=parent] .ab-roll-c>span,:focus-visible>[data-ab-roll][data-on=parent] .ab-roll-c>span{transform:translateY(calc(var(--ab-roll-h) * -1))}
[data-ab-roll][data-down][data-on=self]:hover .ab-roll-c>span,[data-ab-roll][data-down][data-on=self]:focus-visible .ab-roll-c>span,
:hover>[data-ab-roll][data-down][data-on=parent] .ab-roll-c>span,:focus-visible>[data-ab-roll][data-down][data-on=parent] .ab-roll-c>span{transform:translateY(var(--ab-roll-h))}
[data-ab-roll] .ab-roll-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:reduce){[data-ab-roll] .ab-roll-c>span{transition:none;transform:none!important}}`;

/**
 * Text whose letters roll up (or down) one after another on hover, swapping in a fresh copy.
 * Splits by grapheme, so Bangla conjuncts and vowel signs roll as one letter.
 *
 *   <TextRoll as="a" href="/work">Selected work</TextRoll>
 *   <a href="/contact" className="btn"><TextRoll hoverOn="parent">যোগাযোগ</TextRoll></a>
 */
export default function TextRoll<T extends ElementType = "span">({
  children,
  as,
  stagger = 25,
  duration = 450,
  direction = "up",
  hoverOn = "self",
  hoverColor,
  className = "",
  style,
  ...rest
}: TextRollProps<T>) {
  const text = String(children ?? "");
  const words = text.split(/(\s+)/);
  let i = 0;
  const parts = words.map((w, wi) => {
    if (!w) return null;
    if (/^\s+$/.test(w)) return w;
    return (
      <span className="ab-roll-w" key={wi}>
        {splitGraphemes(w).map((g, gi) => (
          <span className="ab-roll-c" key={gi}>
            <span style={{ ["--i" as string]: i++ }}>{g}</span>
          </span>
        ))}
      </span>
    );
  });

  return createElement(
    as ?? "span",
    {
      ...rest,
      className,
      "data-ab-roll": "",
      "data-on": hoverOn,
      "data-down": direction === "down" ? "" : undefined,
      style: {
        ["--ab-roll-s" as string]: `${stagger}ms`,
        ["--ab-roll-d" as string]: `${duration}ms`,
        ...(hoverColor ? { ["--ab-roll-col" as string]: hoverColor } : null),
        ...style,
      },
    },
    <style href="animbits-text-roll" precedence="animbits">{CSS}</style>,
    <span className="ab-roll-sr">{text}</span>,
    <span aria-hidden="true">{parts}</span>,
  );
}
