# animbits

Named animation effects for Next.js (App Router) and React.

| Effect | Import | Extra dependency |
|---|---|---|
| Tunnel 3D | `animbits/tunnel-3d` | `three` |
| Fluid Cursor | `animbits/fluid-cursor` | none |
| Text Pressure | `animbits/text-pressure` | none (needs a variable font with `wght` + `wdth`, e.g. Roboto Flex) |
| Split Text | `animbits/split-text` | none |
| Blur Text | `animbits/blur-text` | none |
| Shiny Text | `animbits/shiny-text` | none |
| Scramble Text | `animbits/scramble-text` | none |
| Gradient Text | `animbits/gradient-text` | none |
| Typewriter | `animbits/typewriter` | none |
| Rotating Words | `animbits/rotating-words` | none |
| Count Up | `animbits/count-up` | none |
| Circular Text | `animbits/circular-text` | none |
| Glitch Text | `animbits/glitch-text` | none (WebGL2) |
| Magnetic Button | `animbits/magnetic-button` | none |
| Click Spark | `animbits/click-spark` | none (WebGL2) |
| Cursor Trail | `animbits/cursor-trail` | none (WebGL2) |
| Spotlight Cursor | `animbits/spotlight-cursor` | none |
| Blob Cursor | `animbits/blob-cursor` | none |
| Aurora | `animbits/aurora` | none (WebGL2) |
| Particles | `animbits/particles` | none (WebGL2) |
| Starfield | `animbits/starfield` | none (WebGL2) |
| Waves | `animbits/waves` | none (WebGL2) |
| Dot Grid | `animbits/dot-grid` | none (WebGL2) |
| Mesh Gradient | `animbits/mesh-gradient` | none (WebGL2) |
| Grid Distortion | `animbits/grid-distortion` | `three` |
| Metaballs | `animbits/metaballs` | none (WebGL2) |
| Tilt Card | `animbits/tilt-card` | none |
| Spotlight Card | `animbits/spotlight-card` | none |
| Marquee | `animbits/marquee` | none |
| Border Beam | `animbits/border-beam` | none |
| Dock | `animbits/dock` | none |
| Scroll Reveal | `animbits/scroll-reveal` | none |
| Parallax | `animbits/parallax` | none |
| Particle Morph | `animbits/particle-morph` | none (WebGL2) |
| Distort Text | `animbits/distort-text` | none (WebGL2) |
| Text Dissolve | `animbits/text-dissolve` | none (WebGL2) |
| Liquid Chrome | `animbits/liquid-chrome` | none (WebGL2) |
| Image Distortion | `animbits/image-distortion` | none (WebGL2) |
| Glass Lens | `animbits/glass-lens` | none (WebGL2) |
| Synthwave Scene | `animbits/synthwave-scene` | `three` |
| Galaxy | `animbits/galaxy` | `three` |
| Noise Sphere | `animbits/noise-sphere` | `three` |
| Circular Gallery | `animbits/circular-gallery` | `three` |
| Infinite Gallery | `animbits/infinite-gallery` | `three` |
| Cover Flow | `animbits/cover-flow` | none |
| Stacked Cards | `animbits/stacked-cards` | none |

## Install

```bash
npm i animbits
npm i three            # only for Tunnel3D, GridDistortion, SynthwaveScene, Galaxy, NoiseSphere, CircularGallery, InfiniteGallery
```

## Usage

```tsx
// app/layout.tsx: fluid ink over the whole site
import { FluidCursor } from "animbits/fluid-cursor";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}<FluidCursor /></body>
    </html>
  );
}
```

```tsx
// app/page.tsx
import { Roboto_Flex } from "next/font/google";
import { Tunnel3D } from "animbits/tunnel-3d";
import { TextPressure } from "animbits/text-pressure";

const flex = Roboto_Flex({ subsets: ["latin"], axes: ["wdth"] });

export default function Page() {
  return (
    <section style={{ position: "relative", height: "100vh", display: "grid", placeItems: "center" }}>
      <Tunnel3D color="#00e5ff" speed={1.5} />
      <h1 style={{ position: "relative", fontSize: 120 }}>
        <TextPressure text="HELLO" className={flex.className} />
      </h1>
    </section>
  );
}
```

Background effects fill their nearest positioned parent (`position: absolute; inset: 0`), like Tunnel3D.

ImageDistortion and GlassLens draw your image with WebGL, so images from another domain must be served with CORS headers (images in your own `public/` folder always work).

All components are client components (`"use client"` is included), clean up after themselves, and respect `prefers-reduced-motion`.

## Props

**Tunnel3D**: `color`, `background`, `speed`, `tunnelRadius`, `mouseInfluence`, `className`
**FluidCursor**: `splatForce`, `splatRadius`, `densityDissipation`, `velocityDissipation`, `curl`, `color` (`[r,g,b]` 0–1), `intensity`, `zIndex`
**TextPressure**: `text`, `className`, `minWeight`, `maxWeight`, `minWidth`, `maxWidth`, `radius`, `smoothing`
**SplitText**: `text`, `className`, `splitBy` (`"letters"` | `"words"`), `stagger`, `duration`, `distance`, `easing`, `threshold`, `once`
**BlurText**: `text`, `className`, `splitBy` (`"words"` | `"letters"`), `blur`, `stagger`, `duration`, `distance`, `threshold`, `once`
**ShinyText**: `text`, `className`, `color`, `shineColor`, `duration`, `pause`, `width`, `angle`, `holographic`, `holoIntensity`, `followCursor`
**ScrambleText**: `text`, `className`, `trigger` (`"view"` | `"hover"` | `"both"`), `duration`, `speed`, `characters`, `revealOrder` (`"start"` | `"end"` | `"random"`), `once`
**GradientText**: `text`, `className`, `colors`, `duration`, `direction` (`"left"` | `"right"`)
**Typewriter**: `text` (string or string[]), `className`, `typeSpeed`, `deleteSpeed`, `pause`, `loop`, `caret`, `caretChar`, `startDelay`, `startOnView`
**RotatingWords**: `words`, `before`, `after`, `className`, `wordClassName`, `interval`, `duration`, `animateWidth`
**CountUp**: `to`, `from`, `duration`, `delay`, `decimals`, `separator`, `decimalMark`, `prefix`, `suffix`, `className`, `once`
**CircularText**: `text`, `className`, `size`, `duration`, `hoverSpeed`, `direction` (`"clockwise"` | `"counterclockwise"`), `children` (center content)
**GlitchText** (WebGL2): `text`, `className`, `colors` (`[string, string]`), `intensity`, `frequency`, `trigger` (`"always"` | `"hover"`)
**MagneticButton**: `children`, `className`, `strength`, `radius`, `smoothing`, `maxOffset`
**ClickSpark** (WebGL2): `color`, `count`, `size`, `radius`, `duration`, `lineWidth` (streak length), `gravity`, `ring`, `zIndex`
**CursorTrail** (WebGL2): `color` (string or `[tail, head]`), `width`, `length`, `smoothing`, `sparks`, `zIndex`
**SpotlightCursor** (place inside a `position: relative` section): `mode` (`"glow"` | `"flashlight"`), `color`, `intensity`, `size`, `darkness`, `smoothing`, `className`
**BlobCursor**: `color`, `size`, `count`, `smoothing`, `gooeyness`, `hideCursor`, `blendMode`, `zIndex`
**Aurora**: `colors` (3), `speed`, `intensity`, `className`
**Particles** (WebGL2, GPU-simulated): `count`, `color` (string or `[slow, fast]`), `size`, `speed`, `mouseMode` (`"vortex"` | `"repel"` | `"attract"` | `"none"`), `mouseRadius`, `trail`, `turbulence`, `className`
**Starfield** (WebGL2): `speed` (eases smoothly when changed; 6+ = hyperspace), `count`, `color`, `warpColor`, `background`, `streak`, `className`
**Waves** (WebGL2): `lines`, `colors`, `amplitude`, `frequency`, `spacing`, `speed`, `lineWidth`, `position`, `mouseInfluence`, `className`
**DotGrid** (WebGL2): `spacing`, `size`, `color`, `activeColor`, `radius`, `push`, `grow`, `ripple`, `className`
**MeshGradient**: `colors` (4), `speed`, `warp`, `grain`, `className`
**GridDistortion**: `color`, `background`, `amplitude`, `speed`, `scroll`, `cellSize`, `mouseInfluence`, `className`
**Metaballs**: `color` (string or `[bottom, top]`), `count`, `size`, `speed`, `followMouse`, `className`
**TiltCard**: `children`, `className`, `style`, `maxTilt`, `scale`, `perspective`, `glare`, `glareOpacity`, `smoothing`
**SpotlightCard**: `children`, `className`, `style`, `color`, `size`, `intensity`, `borderWidth`
**Marquee**: `children`, `className`, `speed` (px/s), `direction` (`"left"` | `"right"`), `pauseOnHover`, `gap`, `fade`
**BorderBeam** (place inside a `position: relative` card): `color`, `colorTo`, `duration`, `length`, `borderWidth`, `reverse`, `delay`, `className`
**Dock**: `items` (`{ icon, label, href?, onClick? }[]`), `className`, `itemClassName`, `baseSize`, `maxSize`, `distance`, `gap`, `smoothing`
**ScrollReveal**: `children`, `className`, `direction` (`"up"` | `"down"` | `"left"` | `"right"` | `"none"`), `distance`, `duration`, `delay`, `stagger`, `threshold`, `once`
**Parallax**: `children`, `className`, `speed`, `axis` (`"y"` | `"x"`), `smoothing`
**ParticleMorph**: `words`, `height`, `colors`, `particleCount`, `particleSize`, `interval`, `fontWeight`, `fontFamily`, `mouseRadius`, `mouseForce`, `swirl`, `className`
**DistortText**: `text`, `className` (font, size and color are copied from it), `intensity`, `chromatic`, `idleWave`, `radius`
**TextDissolve**: `text`, `className`, `trigger` (`"scroll"` | `"hover"` | `"loop"`), `glowColor`, `emberColor`, `sparkCount`, `sparkSize`, `spread`, `duration`
**LiquidChrome**: `tint`, `background`, `count`, `speed`, `iridescence`, `followMouse`, `quality`, `className`
**ImageDistortion**: `src`, `alt`, `className`/`style` (give the frame a size), `intensity`, `radius`, `persistence`, `rgbShift`
**GlassLens**: `src`, `alt`, `className`/`style`, `shape` (`"circle"` | `"pill"` | `"square"`), `size`, `refraction`, `dispersion`, `magnify`, `drift`
**SynthwaveScene**: `sunColors`, `gridColor`, `skyColors`, `speed`, `mountainHeight`, `bloom`, `mouseInfluence`, `className`
**Galaxy**: `count`, `arms`, `spin`, `randomness`, `innerColor`, `outerColor`, `background`, `speed`, `size`, `bloom`, `mouseInfluence`, `className`
**NoiseSphere**: `colorA`, `colorB`, `background`, `distortion`, `frequency`, `speed`, `bloom`, `wireframe`, `mouseReact`, `className`
**CircularGallery**: `items` (`{ src, alt }[]`), `height`, `bend`, `gap`, `radius`, `autoScroll`, `label`, `className`
**InfiniteGallery**: `items` (`{ src, alt }[]`), `height`, `background`, `speed`, `spacing`, `spread`, `captureWheel`, `label`, `className`
**CoverFlow**: `children` (one card each), `cardWidth`, `cardHeight`, `spacing`, `angle`, `reflection`, `initialIndex`, `onChange`, `label`, `className`
**StackedCards**: `children` (top first), `width`, `height`, `visible`, `threshold`, `loop`, `onSwipe`, `label`, `className`

## License

MIT
