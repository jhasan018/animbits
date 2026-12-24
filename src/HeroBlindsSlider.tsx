"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { blindsFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. Blinds open across the screen, each sliding its slice of the new image into place.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroBlindsSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={blindsFx} />;
}
