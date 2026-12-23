// No "use client" here: these helpers can be called from server components too.
export { splitGraphemes, splitWords } from "./lib/segment";
export { morphName } from "./lib/morph-name";
export { guessPerformanceTier, measurePerformanceTier, usePerformanceTier, type PerformanceTier } from "./lib/performance";
export { themeInitScript } from "./lib/theme";
