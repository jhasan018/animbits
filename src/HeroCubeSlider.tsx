"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { cubeFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. The hero turns like a 3D cube and pulls back a little mid-turn.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroCubeSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={cubeFx} />;
}
