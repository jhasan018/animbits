"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { liquidFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. A liquid, noise-driven dissolve with a light colour split, drawn with WebGL.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroLiquidSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={liquidFx} />;
}
