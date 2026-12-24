"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { flipFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. Vertical panels flip over in 3D one after another, with the new image on their backs.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroFlipSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={flipFx} />;
}
