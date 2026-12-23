"use client";

import { useEffect, useRef } from "react";

type TypewriterProps = {
  /** One string, or several to type one after another. */
  text: string | string[];
  className?: string;
  /** Milliseconds per typed character. */
  typeSpeed?: number;
  /** Milliseconds per deleted character. */
  deleteSpeed?: number;
  /** Milliseconds to hold a finished string before deleting it. */
  pause?: number;
  /** Start over after the last string. With loop off, the last string stays. */
  loop?: boolean;
  /** Show the caret. */
  caret?: boolean;
  /** Character used for the caret. */
  caretChar?: string;
  /** Milliseconds to wait before typing starts. */
  startDelay?: number;
  /** Wait until the text scrolls into view before typing. */
  startOnView?: boolean;
};

export default function Typewriter({
  text,
  className = "",
  typeSpeed = 60,
  deleteSpeed = 30,
  pause = 1500,
  loop = true,
  caret = true,
  caretChar = "|",
  startDelay = 0,
  startOnView = true,
}: TypewriterProps) {
  const rootRef = useRef<HTMLSpanElement>(null);
  const outRef = useRef<HTMLSpanElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);

  const list = (Array.isArray(text) ? text : [text]).filter((s) => s.length > 0);
  const key = list.join("\u0000");
  const label = list.join(", ");

  useEffect(() => {
    const root = rootRef.current;
    const out = outRef.current;
    if (!root || !out || list.length === 0) return;

    // Reduced motion: show the first string, steady caret, no typing.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      out.textContent = list[0];
      return;
    }

    out.textContent = "";
    const blink =
      caretRef.current && typeof caretRef.current.animate === "function"
        ? caretRef.current.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], {
            duration: 1000,
            iterations: Infinity,
          })
        : null;

    let word = 0;
    let chars = 0;
    let phase: "typing" | "holding" | "deleting" | "done" = "typing";
    let timer: ReturnType<typeof setTimeout> | undefined;
    let visible = !startOnView;
    let started = false;
    let pending = 0; // delay owed when we resume after being paused off-screen

    const schedule = (ms: number) => {
      clearTimeout(timer);
      if (!visible) {
        pending = ms;
        return;
      }
      timer = setTimeout(step, ms);
    };

    const step = () => {
      const current = Array.from(list[word]);
      if (phase === "typing") {
        chars++;
        out.textContent = current.slice(0, chars).join("");
        if (chars >= current.length) {
          const last = word === list.length - 1;
          if (last && !loop) {
            phase = "done";
            return;
          }
          phase = "holding";
          schedule(pause);
          return;
        }
        schedule(typeSpeed);
      } else if (phase === "holding") {
        phase = "deleting";
        schedule(deleteSpeed);
      } else if (phase === "deleting") {
        chars--;
        out.textContent = current.slice(0, Math.max(0, chars)).join("");
        if (chars <= 0) {
          word = (word + 1) % list.length;
          phase = "typing";
          schedule(typeSpeed * 4);
          return;
        }
        schedule(deleteSpeed);
      }
    };

    const start = () => {
      if (started) return;
      started = true;
      schedule(startDelay + typeSpeed);
    };

    // Pause typing and blinking while off-screen; resume where we left off.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        blink?.play();
        if (!started) start();
        else if (pending) {
          const ms = pending;
          pending = 0;
          schedule(ms);
        }
      } else {
        blink?.pause();
        if (timer !== undefined && phase !== "done") {
          clearTimeout(timer);
          timer = undefined;
          pending = pending || typeSpeed;
        }
      }
    });
    io.observe(root);
    if (!startOnView) start();

    return () => {
      clearTimeout(timer);
      io.disconnect();
      blink?.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, typeSpeed, deleteSpeed, pause, loop, startDelay, startOnView]);

  return (
    <span ref={rootRef} className={className} aria-label={label} role="text" style={{ display: "inline-block" }}>
      <span ref={outRef} aria-hidden="true" style={{ whiteSpace: "pre-wrap" }} />
      {caret ? (
        <span ref={caretRef} aria-hidden="true" style={{ display: "inline-block", marginLeft: "0.05em" }}>
          {caretChar}
        </span>
      ) : null}
    </span>
  );
}
