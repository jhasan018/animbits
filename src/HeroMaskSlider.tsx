"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { maskFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. A slanted mask sweeps across, led by a thin band of light, while the new image settles from a zoom.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroMaskSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={maskFx} />;
}
