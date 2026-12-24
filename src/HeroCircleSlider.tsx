"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { circleFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. The next image opens as a circle from where you click or swipe, with a ripple ring.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroCircleSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={circleFx} />;
}
