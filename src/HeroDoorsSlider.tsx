"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { doorsFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. The current image opens like a pair of doors onto the next property.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroDoorsSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={doorsFx} />;
}
