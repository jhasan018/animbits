"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

type SoundToggleProps = {
  /** The background audio file. It loops. */
  src: string;
  /** Volume when on, 0–1. */
  volume?: number;
  /** Fade time when turning on or off, in ms. */
  fade?: number;
  /**
   * Remember the visitor's choice on this device. If they left sound on last time,
   * it comes back on at their first click or key press (browsers don't allow sound before that).
   */
  remember?: boolean;
  /** Storage key for the remembered choice. */
  storageKey?: string;
  /** Number of bars. */
  bars?: number;
  /** Text next to the bars. Leave both empty for bars only. */
  onLabel?: string;
  offLabel?: string;
  /** Accessible name of the button. */
  label?: string;
  color?: string;
  className?: string;
  style?: CSSProperties;
  onChange?: (on: boolean) => void;
};

/**
 * A sound on/off button with animated equaliser bars, for background audio.
 * It always starts silent, fades in and out, pauses in background tabs, and can remember the choice.
 */
export default function SoundToggle({
  src,
  volume = 0.5,
  fade = 600,
  remember = true,
  storageKey = "animbits-sound",
  bars = 4,
  onLabel = "Sound on",
  offLabel = "Sound off",
  label = "Background sound",
  color = "currentColor",
  className = "",
  style,
  onChange,
}: SoundToggleProps) {
  const [on, setOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeRaf = useRef(0);
  const changeRef = useRef(onChange);
  changeRef.current = onChange;

  const ramp = (to: number, done?: () => void) => {
    const a = audioRef.current;
    if (!a) return;
    cancelAnimationFrame(fadeRaf.current);
    const from = a.volume;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / Math.max(1, fade));
      a.volume = Math.max(0, Math.min(1, from + (to - from) * t));
      if (t < 1) fadeRaf.current = requestAnimationFrame(step);
      else done?.();
    };
    fadeRaf.current = requestAnimationFrame(step);
  };

  const set = (next: boolean, save = true) => {
    let a = audioRef.current;
    if (!a) {
      a = new Audio(src);
      a.loop = true;
      a.preload = "auto";
      a.volume = 0;
      audioRef.current = a;
    }
    if (next) {
      a.play().then(
        () => ramp(volume),
        () => setOn(false),
      );
    } else ramp(0, () => a?.pause());
    setOn(next);
    changeRef.current?.(next);
    if (save && remember) {
      try {
        localStorage.setItem(storageKey, next ? "on" : "off");
      } catch {
        /* storage blocked: nothing to remember */
      }
    }
  };

  // Bring sound back on the first interaction if the visitor left it on.
  useEffect(() => {
    if (!remember) return;
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(storageKey);
    } catch {
      saved = null;
    }
    if (saved !== "on") return;
    const resume = (e: Event) => {
      // A click on the toggle itself is handled by the toggle.
      if ((e.target as Element | null)?.closest?.("[data-ab-sound]")) return;
      set(true, false);
      off();
    };
    const off = () => {
      window.removeEventListener("pointerdown", resume, true);
      window.removeEventListener("keydown", resume, true);
    };
    window.addEventListener("pointerdown", resume, true);
    window.addEventListener("keydown", resume, true);
    return off;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remember, storageKey]);

  // Pause in background tabs, resume when back.
  useEffect(() => {
    const onVis = () => {
      const a = audioRef.current;
      if (!a || !on) return;
      if (document.hidden) a.pause();
      else a.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [on]);

  useEffect(
    () => () => {
      cancelAnimationFrame(fadeRaf.current);
      audioRef.current?.pause();
      audioRef.current = null;
    },
    [],
  );

  const text = on ? onLabel : offLabel;
  return (
    <button
      type="button"
      data-ab-sound=""
      data-on={on ? "" : undefined}
      aria-pressed={on}
      aria-label={label}
      className={className}
      onClick={() => set(!on)}
      style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "none", border: 0, padding: 6, font: "inherit", color: "inherit", cursor: "pointer", ...style }}
    >
      <style href="animbits-sound-toggle" precedence="animbits">
        {`[data-ab-sound] .ab-snd-bars{display:inline-flex;align-items:flex-end;gap:2px;height:16px}
[data-ab-sound] .ab-snd-bars i{display:block;width:3px;height:100%;border-radius:2px;transform-origin:50% 100%;transform:scaleY(.18);transition:transform .4s ease}
[data-ab-sound][data-on] .ab-snd-bars i{animation:ab-snd 1s ease-in-out infinite alternate;animation-delay:calc(var(--i) * -.37s);animation-duration:calc(.7s + var(--i) * .13s)}
@keyframes ab-snd{0%{transform:scaleY(.25)}35%{transform:scaleY(.9)}70%{transform:scaleY(.45)}100%{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){[data-ab-sound][data-on] .ab-snd-bars i{animation:none;transform:scaleY(calc(.4 + var(--i) * .15))}}`}
      </style>
      <span className="ab-snd-bars" aria-hidden="true">
        {Array.from({ length: bars }, (_, i) => (
          <i key={i} style={{ background: color, ["--i" as string]: i }} />
        ))}
      </span>
      {text ? <span>{text}</span> : null}
    </button>
  );
}
