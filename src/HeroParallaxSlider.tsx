"use client";

import { HeroCore, type HeroSliderProps } from "./lib/hero";
import { parallaxFx } from "./lib/hero-fx";

export type { HeroSlide, HeroSliderProps } from "./lib/hero";

/**
 * Full-screen hero slider. Slides push across while each image moves at half speed inside its frame.
 * Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line,
 * and a card showing the next slide. With reduced motion it crossfades.
 */
export default function HeroParallaxSlider(props: HeroSliderProps) {
  return <HeroCore {...props} effect={parallaxFx} />;
}
