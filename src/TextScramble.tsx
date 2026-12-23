"use client";

import { createElement, useEffect, useRef, type CSSProperties, type ElementType } from "react";
import { splitGraphemes } from "./lib/segment";

type Charset = "auto" | "latin" | "bangla" | "digits" | "symbols";

type TextScrambleProps = {
  /** The text to land on. Changing it scrambles from the old text to the new one. */
  text: string;
  as?: ElementType;
  /** When to play: on scroll into view, on hover, as soon as it mounts, or only when `text` changes. */
  trigger?: "inView" | "hover" | "mount" | "change";
  /** Total time, in ms. */
  duration?: number;
  /**
   * Characters to flicker through. "auto" picks per letter: Bangla letters flicker through Bangla,
   * digits through digits of the same script, Latin through Latin. Or pass your own string.
   */
  chars?: Charset | string;
  /** Class for letters that haven't landed yet (e.g. a dimmer color). */
  scrambleClassName?: string;
  /** Play again every time it scrolls back into view. */
  repeat?: boolean;
  className?: string;
  style?: CSSProperties;
};

const SETS = {
  latinUpper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  latinLower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  banglaDigits: "০১২৩৪৫৬৭৮৯",
  bangla: "কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযরলশষসহড়ঢ়য়",
  devanagari: "कखगघचछजझटठडढणतथदधनपफबभमयरलवशषसह",
  symbols: "!<>-_\\/[]{}=+*^?#%&@$",
};

function setFor(target: string, chars: Charset | string): string {
  if (chars === "latin") return SETS.latinUpper;
  if (chars === "bangla") return SETS.bangla;
  if (chars === "digits") return SETS.digits;
  if (chars === "symbols") return SETS.symbols;
  if (chars !== "auto") return chars;
  const c = target.codePointAt(0) ?? 0;
  if (c >= 0x09e6 && c <= 0x09ef) return SETS.banglaDigits;
  if (c >= 0x0980 && c <= 0x09ff) return SETS.bangla;
  if (c >= 0x0900 && c <= 0x097f) return SETS.devanagari;
  if (/\d/.test(target)) return SETS.digits;
  if (/[a-z]/.test(target)) return SETS.latinLower;
  if (/[A-Z]/.test(target)) return SETS.latinUpper;
  return SETS.symbols;
}

const pick = (s: string) => {
  const g = splitGraphemes(s);
  return g[(Math.random() * g.length) | 0] ?? "";
};

/**
 * Text that decodes from flickering random characters into the real words, one letter at a time.
 * Bangla flickers through Bangla letters and stays whole. Screen readers only ever hear the real text.
 */
export default function TextScramble({
  text,
  as = "span",
  trigger = "inView",
  duration = 900,
  chars = "auto",
  scrambleClassName = "",
  repeat = false,
  className = "",
  style,
}: TextScrambleProps) {
  const rootRef = useRef<HTMLElement>(null);
  const outRef = useRef<HTMLSpanElement>(null);
  const shown = useRef(text);
  const playRef = useRef<(from?: string) => void>(() => {});
  const textRef = useRef(text);
  textRef.current = text;

  useEffect(() => {
    const root = rootRef.current;
    const out = outRef.current;
    if (!root || !out) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const render = (cells: { ch: string; done: boolean }[]) => {
      out.replaceChildren(
        ...cells.map((c) => {
          if (c.done || !scrambleClassName) return document.createTextNode(c.ch);
          const s = document.createElement("span");
          s.className = scrambleClassName;
          s.textContent = c.ch;
          return s;
        }),
      );
    };

    const play = (from = "") => {
      cancelAnimationFrame(raf);
      const text = textRef.current;
      const target = splitGraphemes(text);
      if (reduced) {
        out.textContent = text;
        shown.current = text;
        return;
      }
      const old = splitGraphemes(from);
      const n = Math.max(target.length, old.length);
      // Each letter lands at its own moment, roughly left to right.
      const plan = Array.from({ length: n }, (_, i) => {
        const to = target[i] ?? "";
        const start = (i / n) * duration * 0.35 * Math.random();
        const end = (i / n) * duration * 0.6 + duration * 0.25 + Math.random() * duration * 0.15;
        const set = /\s/.test(to) || to === "" ? "" : setFor(to, chars);
        return { from: old[i] ?? "", to, start, end, set, ch: old[i] ?? "", next: 0 };
      });
      const t0 = performance.now();
      const step = (now: number) => {
        const t = now - t0;
        let all = true;
        const cells = plan.map((p) => {
          if (t >= p.end || !p.set) return { ch: p.to, done: true };
          all = false;
          if (t < p.start) return { ch: p.from || " ", done: false };
          if (now >= p.next) {
            p.ch = pick(p.set);
            p.next = now + 45 + Math.random() * 40;
          }
          return { ch: p.ch, done: false };
        });
        render(cells);
        if (!all) raf = requestAnimationFrame(step);
        else {
          out.textContent = text;
          shown.current = text;
        }
      };
      raf = requestAnimationFrame(step);
    };
    playRef.current = play;

    let io: IntersectionObserver | null = null;
    const onEnter = () => play(shown.current === textRef.current ? "" : shown.current);
    if (trigger === "inView") {
      let seen = false;
      io = new IntersectionObserver(
        ([e]) => {
          if (e.isIntersecting && (!seen || repeat)) {
            seen = true;
            play();
          }
        },
        { threshold: 0.5 },
      );
      io.observe(root);
    } else if (trigger === "mount") play();
    else if (trigger === "hover") root.addEventListener("pointerenter", onEnter);

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      root.removeEventListener("pointerenter", onEnter);
    };
  }, [trigger, duration, chars, scrambleClassName, repeat]);

  // A new `text` scrambles from what's showing now.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    playRef.current(shown.current);
  }, [text]);

  return createElement(
    as,
    { ref: rootRef, className, style },
    <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{text}</span>,
    <span ref={outRef} aria-hidden="true">
      {text}
    </span>,
  );
}
