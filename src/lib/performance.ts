import { useEffect, useState } from "react";

/** "high": run the full effect. "low": use the lighter version. */
export type PerformanceTier = "high" | "low";

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

/**
 * Quick, synchronous guess from what the browser reports: CPU cores, device memory and data saver.
 * Returns "high" on the server, where nothing is known yet.
 */
export function guessPerformanceTier(): PerformanceTier {
  if (typeof navigator === "undefined") return "high";
  const nav = navigator as NavigatorExtras;
  if (nav.connection?.saveData) return "low";
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) return "low";
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4) return "low";
  return "high";
}

/**
 * Measure the real frame rate for a short moment. Resolves "low" if frames are slow (under ~45 fps)
 * or the tab is hidden.
 */
export function measurePerformanceTier(durationMs = 500): Promise<PerformanceTier> {
  if (typeof window === "undefined" || typeof requestAnimationFrame !== "function") return Promise.resolve("high");
  return new Promise((resolve) => {
    let frames = 0;
    let start = 0;
    const step = (now: number) => {
      if (!start) start = now;
      frames++;
      if (now - start < durationMs) requestAnimationFrame(step);
      else resolve((frames * 1000) / (now - start) < 45 ? "low" : "high");
    };
    requestAnimationFrame(step);
  });
}

// One shared answer per page, so many components don't each run their own frame test.
let cached: Promise<PerformanceTier> | null = null;

/**
 * React hook: "high" or "low". Starts from the quick guess, then confirms with a short frame-rate
 * test. Pass `force` to skip detection (for example from a component's `quality` prop).
 */
export function usePerformanceTier(force?: PerformanceTier): PerformanceTier {
  const [tier, setTier] = useState<PerformanceTier>("high");
  useEffect(() => {
    if (force) {
      setTier(force);
      return;
    }
    const guess = guessPerformanceTier();
    setTier(guess);
    if (guess === "low") return;
    let alive = true;
    cached ??= measurePerformanceTier();
    cached.then((t) => alive && setTier(t));
    return () => {
      alive = false;
    };
  }, [force]);
  return tier;
}
