"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { tilesFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. The new image builds up from tiles that pop in outward from where you click.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroTilesSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={tilesFx} />;
}
