"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type PreloaderProps = {
  /** How the preloader leaves once loading is done. */
  exit?: "curtain" | "split" | "fade" | "circle";
  /** Background of the overlay. */
  background?: string;
  /** Text color of the overlay. */
  color?: string;
  /** Show the 0–100 counter. */
  counter?: boolean;
  /** Locale for the counter's digits, e.g. "bn-BD" counts ০ to ১০০. */
  locale?: string;
  /** Small text shown above the counter, such as your brand name. */
  label?: ReactNode;
  /** Your own content in the middle of the overlay (shown instead of the label). */
  children?: ReactNode;
  /** Shortest time on screen, in ms, so a fast load doesn't flash. */
  minDuration?: number;
  /** Longest time on screen, in ms; it leaves even if something never finishes loading. */
  maxDuration?: number;
  /** Wait for the page's images (those in the first HTML) to load. */
  waitForImages?: boolean;
  /** Wait for web fonts to load. */
  waitForFonts?: boolean;
  /** Show it only on the first page view of a browser session. */
  oncePerSession?: boolean;
  /** sessionStorage key used by oncePerSession. */
  storageKey?: string;
  /** Class for the counter digits (font, size). */
  counterClassName?: string;
  /** Called after the exit animation has finished. */
  onComplete?: () => void;
  zIndex?: number;
};

const EXIT_MS = 900;
let hydrated = false;

export default function Preloader({
  exit = "curtain",
  background = "#000000",
  color = "#ffffff",
  counter = true,
  locale = "en-US",
  label,
  children,
  minDuration = 1200,
  maxDuration = 8000,
  waitForImages = true,
  waitForFonts = true,
  oncePerSession = true,
  storageKey = "animbits-preloaded",
  counterClassName = "",
  onComplete,
  zIndex = 10000,
}: PreloaderProps) {
  const [done, setDone] = useState(false);
  // The early script must be in the server HTML (to hide the overlay before first paint on repeat
  // visits). It is only rendered during hydration; a later client-side mount skips it.
  const [withScript] = useState(() => typeof window === "undefined" || !hydrated);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelARef = useRef<HTMLDivElement>(null);
  const panelBRef = useRef<HTMLDivElement>(null);
  const numRef = useRef<HTMLSpanElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    hydrated = true;
    const root = rootRef.current;
    if (!root) return;
    const finish = () => {
      document.documentElement.style.removeProperty("overflow");
      setDone(true);
      onCompleteRef.current?.();
    };

    let seenBefore = false;
    try {
      seenBefore = oncePerSession && !!sessionStorage.getItem(storageKey);
    } catch {
      /* storage blocked: show it */
    }
    if (seenBefore) {
      finish();
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
    document.documentElement.style.overflow = "hidden";

    // Real progress: fonts count as one item, each unfinished image as one more.
    let total = 0;
    let loaded = 0;
    const cleanups: (() => void)[] = [];
    if (waitForFonts && document.fonts) {
      total++;
      document.fonts.ready.then(() => loaded++);
    }
    if (waitForImages) {
      for (const img of Array.from(document.images)) {
        // Lazy images below the fold won't load until the user scrolls, so don't wait for them.
        if (img.complete || img.loading === "lazy" || img.closest("[data-animbits-preloader]")) continue;
        total++;
        const onDone = () => {
          loaded++;
          img.removeEventListener("load", onDone);
          img.removeEventListener("error", onDone);
        };
        img.addEventListener("load", onDone);
        img.addEventListener("error", onDone);
        cleanups.push(() => {
          img.removeEventListener("load", onDone);
          img.removeEventListener("error", onDone);
        });
      }
    }

    const start = performance.now();
    let shown = 0;
    let raf = 0;
    let exitTimer = 0;
    let exiting = false;

    const leave = () => {
      exiting = true;
      try {
        if (oncePerSession) sessionStorage.setItem(storageKey, "1");
      } catch {
        /* ignore */
      }
      const ms = reduced ? 250 : EXIT_MS;
      const ease = `cubic-bezier(0.76, 0, 0.24, 1)`;
      const a = panelARef.current;
      const b = panelBRef.current;
      const content = root.querySelector<HTMLElement>("[data-preloader-content]");
      if (content) {
        content.style.transition = `opacity ${ms * 0.4}ms`;
        content.style.opacity = "0";
      }
      const kind = reduced ? "fade" : exit;
      if (kind === "fade") {
        root.style.transition = `opacity ${ms}ms ease`;
        root.style.opacity = "0";
      } else if (kind === "curtain" && a) {
        a.style.transition = `transform ${ms}ms ${ease} ${ms * 0.15}ms`;
        a.style.transform = "translateY(-100%)";
      } else if (kind === "split" && a && b) {
        a.style.transition = b.style.transition = `transform ${ms}ms ${ease} ${ms * 0.15}ms`;
        a.style.transform = "translateY(-100%)";
        b.style.transform = "translateY(100%)";
      } else if (kind === "circle" && a) {
        a.style.transition = `clip-path ${ms}ms ${ease} ${ms * 0.15}ms`;
        a.style.clipPath = "circle(0% at 50% 50%)";
      }
      root.style.pointerEvents = "none";
      document.documentElement.style.removeProperty("overflow");
      exitTimer = window.setTimeout(finish, ms * 1.2);
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const real = total ? loaded / total : 1;
      const timeCap = reduced ? 1 : Math.min(1, elapsed / minDuration);
      const target = elapsed >= maxDuration ? 1 : Math.min(real, timeCap);
      // Ease the number toward the target so it counts smoothly instead of jumping.
      shown += (target * 100 - shown) * (reduced ? 1 : 0.08);
      if (target === 1 && shown > 99.5) shown = 100;
      const value = Math.floor(shown);
      if (numRef.current) numRef.current.textContent = fmt.format(value);
      root.setAttribute("aria-valuenow", String(value));
      if (shown >= 100 && (elapsed >= minDuration || reduced)) {
        if (!exiting) leave();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(exitTimer);
      cleanups.forEach((c) => c());
      document.documentElement.style.removeProperty("overflow");
    };
  }, [exit, locale, minDuration, maxDuration, waitForImages, waitForFonts, oncePerSession, storageKey]);

  if (done) return null;

  const panel = {
    position: "absolute" as const,
    left: 0,
    right: 0,
    background,
    willChange: "transform",
  };
  const zero = new Intl.NumberFormat(locale).format(0);

  return (
    <div
      ref={rootRef}
      data-animbits-preloader=""
      role="progressbar"
      aria-label="Loading"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      style={{ position: "fixed", inset: 0, zIndex, color, overflow: "hidden" }}
    >
      {withScript ? (
        <>
          {/* Repeat visit in the same session: hide before first paint, no flash. The rule goes into <head>,
              which React leaves alone during hydration (an attribute on <html> would be a hydration mismatch). */}
          <script
            dangerouslySetInnerHTML={{
              __html: oncePerSession
                ? `try{if(sessionStorage.getItem(${JSON.stringify(storageKey)})){var s=document.createElement("style");s.setAttribute("data-animbits-preloaded","");s.textContent="[data-animbits-preloader]{display:none!important}";document.head.appendChild(s)}}catch(e){}`
                : "",
            }}
          />
        </>
      ) : null}
      {/* Without JavaScript the page must stay usable. */}
      <noscript>
        <style>{"[data-animbits-preloader]{display:none!important}"}</style>
      </noscript>
      {exit === "split" ? (
        <>
          <div ref={panelARef} style={{ ...panel, top: 0, height: "50.5%" }} />
          <div ref={panelBRef} style={{ ...panel, bottom: 0, height: "50.5%" }} />
        </>
      ) : (
        <div ref={panelARef} style={{ ...panel, top: 0, bottom: 0, clipPath: exit === "circle" ? "circle(150% at 50% 50%)" : undefined }} />
      )}
      <div
        data-preloader-content=""
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "clamp(20px, 4vw, 48px)",
          textAlign: "left",
        }}
      >
        <div style={{ fontSize: 16, opacity: 0.8 }}>{children ?? label}</div>
        {counter ? (
          <div
            className={counterClassName}
            style={{ fontSize: "clamp(64px, 14vw, 200px)", fontWeight: 700, lineHeight: 0.9, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.04em" }}
          >
            <span ref={numRef}>{zero}</span>
            <span style={{ fontSize: "0.35em", verticalAlign: "top", marginLeft: "0.08em" }}>%</span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
