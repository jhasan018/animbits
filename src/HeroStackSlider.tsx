"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { stackFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. Like a stack of cards in 3D: the current one lifts toward you, the next rises from behind.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroStackSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={stackFx} />;
}
