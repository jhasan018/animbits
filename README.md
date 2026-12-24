# animbits

Animation components for custom React and Next.js sites, with correct Bangla and Indic text.

- **Heroes:** ten full-screen hero sliders with mask, circle, 3D cube, 3D flip, blinds, tiles, doors, parallax, 3D stack and WebGL liquid transitions.
- **Real estate:** pick a floor on the building, walk a room in 360°, explore floor plans and an exploded floor stack, filter available units, list properties and work out a mortgage.
- **Maps, logos, scroll, text, images, commerce, forms and data:** see the sections below.

Every component is one import, needs no setup, respects reduced motion and works with the keyboard.

> **Upgrading from 0.2?** Version 1.0 replaced the 0.2 effects with components for real client sites: page transitions, scroll stories, forms and pricing. Four showpieces from 0.2 stay. If you use other 0.2 effects, pin `animbits@0.2`.

See every component working together on a demo site: **https://animbits.vercel.app**

## Install

```bash
npm i animbits
```

## Page flow

### ContextCursor

A cursor that grows into a labeled bubble over elements you mark. Mount it once in your root layout. Nothing renders on touch-only devices, and text fields keep the normal cursor.

```tsx
import { ContextCursor } from "animbits/context-cursor";

<ContextCursor color="#111" textColor="#fff" />

<a href="/work/1" data-cursor="View">…</a>
<div data-cursor="Drag">…</div>
<button data-cursor="Play" data-cursor-stick>…</button>      {/* pulled toward the centre */}
<a data-cursor="দেখুন" data-cursor-color="#e11d48">…</a>        {/* own color */}
<iframe data-cursor-hide />                                   {/* custom cursor hidden here */}
```

**Props**: `color`, `textColor`, `size`, `bubbleSize`, `smoothing`, `hideNativeCursor` (`"targets"` | `"always"` | `"never"`), `blendMode` (`"normal"` | `"difference"`), `className`, `zIndex`

### Preloader

A 0 to 100% counter that follows real progress (web fonts and the page's images, except `loading="lazy"` ones), then opens the page with a curtain, split, circle or fade. It shows once per browser session by default, and repeat page views never flash it. Without JavaScript the page stays visible. Put it in your root layout.

```tsx
import { Preloader } from "animbits/preloader";

<Preloader exit="split" label="Studio Name" />
<Preloader locale="bn-BD" />      {/* counts ০ to ১০০ */}
```

**Props**: `exit` (`"curtain"` | `"split"` | `"fade"` | `"circle"`), `background`, `color`, `counter`, `locale`, `label`, `children`, `minDuration`, `maxDuration`, `waitForImages`, `waitForFonts`, `oncePerSession`, `storageKey`, `counterClassName`, `onComplete`, `zIndex`

### PageTransition

Animated navigation between pages of a Next.js App Router site, using the browser's View Transitions. Elements wrapped in `<Morph>` move and resize from one page to the next, such as a card image that becomes the hero of its detail page. Browser back and forward animate too, in the right direction. Browsers without View Transitions get a quick fade through a cover, and users who prefer reduced motion get no animation.

It needs Next.js 15 or later, so it is only exported from `animbits/page-transition`, not from the main `animbits` entry.

```tsx
// app/layout.tsx
import { PageTransition } from "animbits/page-transition";

<body>
  <PageTransition type="fade">{children}</PageTransition>
</body>
```

```tsx
// List page
import { Morph, TransitionLink } from "animbits/page-transition";

<TransitionLink href={`/work/${p.slug}`}>
  <Morph as="img" name={`work-${p.slug}`} src={p.image} alt="" />
  <Morph as="h2" name={`title-${p.slug}`}>{p.title}</Morph>
</TransitionLink>

// Detail page: same names
<Morph as="img" name={`work-${slug}`} src={image} alt="" />
<Morph as="h1" name={`title-${slug}`}>{title}</Morph>
```

- `TransitionLink` is a `next/link` (it still prefetches). Add `transition="slide"` to use a different animation for one link. Ctrl/Cmd-click and `target="_blank"` work as usual.
- `useTransitionRouter()` gives `push`, `replace` and `back` for buttons and code.
- A `Morph` name must be unique on each page. To keep an element still while the page changes (a header, say), give it a `Morph` with the same name on every page.
- `morphName(name)` returns the CSS name, if you'd rather set `view-transition-name` yourself.

**Props**: `type` (`"fade"` | `"slide"` | `"rise"` | `"wipe"` | `"none"`), `duration`, `easing`, `animateHistory`, `maxWait`, `fallbackColor`

### SectionMinimap

A slim rail at the edge of the screen with one segment per section, sized to the section. Segments fill as you read, and each one is a real link that jumps to its section and moves focus there. It stays visible over light and dark sections.

```tsx
import { SectionMinimap } from "animbits/section-minimap";

<SectionMinimap labels="active" />

<section id="work" data-minimap-label="Work">…</section>   {/* or aria-label, or its first heading */}
```

**Props**: `selector`, `side` (`"left"` | `"right"`), `color`, `trackColor`, `blendMode` (`"difference"` | `"normal"`), `labels` (`"hover"` | `"always"` | `"active"`), `height`, `hideBelow`, `ariaLabel`, `className`, `zIndex`

### MenuOverlay

A full-screen menu that opens from its button: a circle grows out of the button (or panels drop in), then big links rise one after another. Hovering a link shows its picture. Focus stays inside while it's open, Escape closes it and returns focus to the button, and the page behind doesn't scroll.

```tsx
import { MenuOverlay } from "animbits/menu-overlay";

<MenuOverlay
  color="#f2b705" textColor="#111"
  items={[
    { label: "Work", href: "/work", image: "/menu/work.webp", meta: "06" },
    { label: "যোগাযোগ", href: "/contact", image: "/menu/contact.webp" },
  ]}
  footer={<a href="mailto:hello@oxbow.studio">hello@oxbow.studio</a>}
  onNavigate={(item) => { router.push(item.href); }}
/>
```

**Props**: `items` (`label`, `href`, `image`, `meta`), `footer`, `shape` (`"circle"` | `"panels"`), `color`, `textColor`, `openLabel`, `closeLabel`, `buttonClassName`, `buttonStyle`, `linkClassName`, `onNavigate`, `label`, `zIndex`.

### SoundToggle

A sound on/off button with animated equaliser bars for background audio. Starts silent, fades in and out, pauses in background tabs, and can remember the choice (sound returns at the visitor's first click or key press).

```tsx
import { SoundToggle } from "animbits/sound-toggle";

<SoundToggle src="/audio/ambient.m4a" volume={0.4} />
```

**Props**: `src`, `volume`, `fade`, `remember`, `storageKey`, `bars`, `onLabel`, `offLabel`, `label`, `color`, `onChange`, `className`, `style`.

### ThemeToggle

A light/dark switch: the new theme spreads in a circle from the button while the sun turns into a moon. Starts from the saved choice or system setting and remembers the choice. Add `themeInitScript()` (from `animbits/utils`) to `<head>` to avoid a flash on load.

```tsx
import { ThemeToggle } from "animbits/theme-toggle";
import { themeInitScript } from "animbits/utils";

<head><script dangerouslySetInnerHTML={{ __html: themeInitScript() }} /></head>
<ThemeToggle />   // sets <html data-theme="dark|light">
```

**Props**: `attribute` (or `"class"`), `storageKey`, `transition` (`"circle"` | `"fade"` | `"none"`), `duration`, `size`, `labels`, `onChange`, `className`, `style`.

### Toaster

Notifications that stack with the newest in front; hover to spread, swipe to dismiss, update a loading toast into a success in place. Timers pause on hover and in background tabs.

```tsx
import { Toaster, toast } from "animbits/toaster";

<Toaster position="bottom-right" />
toast.success("Order placed", { description: "We'll text you when it ships." });
const id = toast.loading("Uploading…"); toast.success("Uploaded", { id });
```

**Props**: `position`, `duration`, `visible`, `width`, `theme`, `className`, `style`, `zIndex`. **toast(message, options)**: `type`, `description`, `duration`, `action`, `id`; plus `toast.success`, `error`, `info`, `loading`, `dismiss`.

## Text

### SplitReveal

A heading or paragraph that rises into view line by line, word by word or letter by letter from behind a mask. Lines are measured in the browser, so they follow the real wrapping; letters split by grapheme, so Bangla stays whole. Screen readers read the sentence once.

```tsx
import { SplitReveal } from "animbits/split-reveal";

<SplitReveal as="h2" by="line">We design brands and websites for people who make real things.</SplitReveal>
```

**Props**: `children` (string), `as`, `by` (`"line"` | `"word"` | `"char"`), `stagger`, `duration`, `delay`, `trigger` (`"inView"` | `"mount"`), `threshold`, `repeat`, `rotate`, `className`, `style`.

### TextRoll

Links and buttons whose letters roll up one after another on hover. CSS only after render.

```tsx
import { TextRoll } from "animbits/text-roll";

<TextRoll as="a" href="/work">Selected work</TextRoll>
<a href="/contact" className="btn"><TextRoll hoverOn="parent">যোগাযোগ</TextRoll></a>
```

**Props**: `children` (string), `as`, `stagger`, `duration`, `direction` (`"up"` | `"down"`), `hoverOn` (`"self"` | `"parent"`), `hoverColor`, `className`, `style`; other props pass to the element.

### TextScramble

Text that decodes from flickering random characters into the real words. Bangla flickers through Bangla letters, digits through digits of the same script. Changing `text` scrambles from the old words to the new ones.

```tsx
import { TextScramble } from "animbits/text-scramble";

<TextScramble as="h2" text="Brand, web and motion" />
<TextScramble text={status} trigger="change" duration={600} />
```

**Props**: `text`, `as`, `trigger` (`"inView"` | `"hover"` | `"mount"` | `"change"`), `duration`, `chars` (`"auto"` | `"latin"` | `"bangla"` | `"digits"` | `"symbols"` | your own string), `scrambleClassName`, `repeat`, `className`, `style`.

### CircularText

A round text badge that turns slowly and spins faster while the page scrolls. The font size adjusts to fill the ring (without stretching letter spacing, so Bangla stays joined).

```tsx
import { CircularText } from "animbits/circular-text";

<CircularText text="Scroll down · Scroll down · Scroll down · " size={160}><ArrowDown /></CircularText>
```

**Props**: `text`, `children`, `size`, `speed`, `scrollBoost`, `fontScale`, `textClassName`, `className`, `style`.

### RotatingWords

One word in a headline that keeps changing, sliding up or flipping, while the line resizes to fit. Pauses off-screen; screen readers hear the full list.

```tsx
import { RotatingWords } from "animbits/rotating-words";

<h1>We build <RotatingWords words={["brands", "websites", "shops"]} /></h1>
```

**Props**: `words`, `interval`, `effect` (`"slide"` | `"flip"`), `srText`, `className`, `style`.

## Scroll

### ScrollStory

Scrollytelling: text steps scroll past while the media beside them stays pinned and changes with each step. On phones the media pins to the top and the text scrolls beneath it. Muted videos in the active step play; the others pause.

```tsx
import { ScrollStory, ScrollStep } from "animbits/scroll-story";

<ScrollStory transition="clip" side="right">
  <ScrollStep media={<img src="/farm.jpg" alt="Coffee farm" />}>
    <h3>Grown in the hills</h3>
    <p>…</p>
  </ScrollStep>
  <ScrollStep media={<video src="/roast.mp4" muted loop playsInline />}>
    <h3>Roasted in small batches</h3>
  </ScrollStep>
</ScrollStory>
```

**Props**: `transition` (`"fade"` | `"slide"` | `"zoom"` | `"clip"`), `side` (`"left"` | `"right"`), `duration`, `top`, `mediaHeight`, `stepHeight`, `breakpoint`, `mobileMediaHeight`, `dimInactive`, `gap`, `className`, `mediaClassName`, `onStepChange`

### FrameScrub

Plays an image sequence frame by frame as the page scrolls. Frames load coarse to fine (every 32nd frame first, then the gaps), so any scroll position shows a nearby frame almost at once. Phones can get their own smaller frame set, and slow devices load only every second frame.

```tsx
import { FrameScrub } from "animbits/frame-scrub";

const pad = (i: number) => String(i + 1).padStart(3, "0");

<FrameScrub
  src={(i) => `/frames/desktop/${pad(i)}.webp`}
  count={150}
  mobile={{ src: (i) => `/frames/mobile/${pad(i)}.webp`, count: 75 }}
  scrollLength="300vh"
  alt="The headphones turning to show the hinge"
>
  <h2 style={{ opacity: "calc(1 - var(--frame-progress) * 3)" }}>Overlay text</h2>
</FrameScrub>
```

Every frame is held in memory once loaded, so keep sequences modest: around 100–150 WebP frames at 1600px wide for desktop, and half as many at 720–900px for phones.

**Props**: `src`, `count`, `mobile`, `breakpoint`, `scrollLength`, `fit` (`"cover"` | `"contain"`), `background`, `smoothing`, `lowTierStep`, `tier` (`"high"` | `"low"`), `alt`, `children`, `className`, `onProgress`

### ScrollTimeline

A timeline whose line draws itself as you scroll and lights up each milestone it reaches. On wide screens milestones alternate sides and the line swings between them; on phones they stack on one side.

```tsx
import { ScrollTimeline, Milestone } from "animbits/scroll-timeline";

<ScrollTimeline color="#d97706">
  <Milestone label="2019" title="Two people, one room">A rented room in Dhanmondi.</Milestone>
  <Milestone label="২০২৩" title="বাংলা ম্যাগাজিন">…</Milestone>
</ScrollTimeline>
```

**Props**: `layout` (`"alternate"` | `"left"`), `breakpoint`, `bend`, `color`, `trackColor`, `lineWidth`, `dotSize`, `dotFill`, `readingLine`, `reveal`, `className`

### ScrollVelocityText

A marquee that runs on its own, speeds up as you scroll, reverses when you scroll up and leans with the speed. Screen readers hear the content once (or `label`, if you pass one); with reduced motion it stands still.

```tsx
import { ScrollVelocityText } from "animbits/scroll-velocity-text";

<ScrollVelocityText separator="✳">Brand identity · Websites · Motion</ScrollVelocityText>
<ScrollVelocityText direction={-1} label="ব্র্যান্ড, ওয়েবসাইট, মোশন">…</ScrollVelocityText>
```

**Props**: `speed`, `direction` (`1` | `-1`), `velocityFactor`, `maxSkew`, `gap`, `separator`, `label`, `className`

### HorizontalScroll

A pinned section where scrolling down moves a row of panels sideways. One pixel down is one pixel sideways, tabbing to a panel scrolls it into view, and on phones it becomes a native swipe row with snap points.

```tsx
import { HorizontalScroll } from "animbits/horizontal-scroll";

<HorizontalScroll gap="28px" progressColor="#f2b705" label="Our process">
  {steps.map((s) => <article key={s.title} style={{ width: "min(440px, 78vw)" }}>…</article>)}
</HorizontalScroll>
```

**Props**: `children`, `gap`, `smooth`, `progress`, `progressColor`, `mobile` (`"swipe"` | `"scroll"`), `breakpoint`, `onProgress`, `trackClassName`, `label`, `className`, `style`.

### ScrollZoom

A picture or video that starts small in a frame and grows to fill the screen as you scroll. Optional words part around the frame, and children fade in over the full-screen picture at the end. Videos play only while on screen.

```tsx
import { ScrollZoom } from "animbits/scroll-zoom";

<ScrollZoom src="/video/walk.mp4" alt="Walking along the riverfront" words={["Padma", "Riverfront"]}>
  <h2>A promenade for 40,000 people</h2>
</ScrollZoom>
```

**Props**: `src`, `alt`, `poster`, `from` (`[width, height]` as a share of the screen), `radius`, `length`, `words`, `wordsClassName`, `children`, `background`, `className`, `style`.

### CurtainFooter

A footer that waits underneath the page: as you reach the end, the page lifts away and uncovers it, its content drifting into place. Put it last, next to your sections, and give the sections a background color so they cover it. A footer taller than the screen scrolls in as normal.

```tsx
import { CurtainFooter } from "animbits/curtain-footer";

<main>…</main>
<CurtainFooter background="#f2b705"><h2>Let's make something real.</h2></CurtainFooter>
```

**Props**: `children`, `background`, `parallax`, `shade`, `className`, `style`.

### Reveal

Elements that fade and slide into place as they scroll into view. `stagger` brings direct children in one after another. Without JavaScript everything shows; reduced motion fades without moving.

```tsx
import { Reveal } from "animbits/reveal";

<Reveal as="h2">Selected work</Reveal>
<Reveal stagger={110} className="grid">{cards}</Reveal>
```

**Props**: `children`, `as`, `effect` (`"fade-up"` | `"fade"` | `"scale"` | `"slide-left"` | `"slide-right"` | `"blur"`), `stagger`, `duration`, `delay`, `distance`, `threshold`, `repeat`, `className`, `style`.

### DrawSVG

Line drawings, signatures, logos and routes that draw themselves stroke by stroke, once in view or following the scroll. Works on any inline SVG with stroked shapes.

```tsx
import { DrawSVG } from "animbits/draw-svg";

<DrawSVG duration={2400}><svg viewBox="0 0 400 300"><path d="…" fill="none" stroke="#f2b705" strokeWidth="3" /></svg></DrawSVG>
```

**Props**: `children` (an `<svg>`), `trigger` (`"inView"` | `"scroll"`), `duration`, `stagger`, `fillAfter`, `scrollLength`, `className`, `style`.

### StackScroll

Cards that pin near the top and stack on each other as you scroll, earlier ones shrinking and dimming behind. CSS sticky does the pinning.

```tsx
import { StackScroll } from "animbits/stack-scroll";

<StackScroll top={80} peek={16}><Card /><Card /><Card /></StackScroll>
```

**Props**: `children`, `top`, `peek`, `shrink`, `dim`, `gap`, `className`, `style`.

## Images

### PixelReveal

An image that resolves from big pixel blocks, or from dithering with few colors, when it scrolls into view. It renders a real `<img>`, so `alt`, `sizes`, `srcSet`, `loading` and `className` work as usual. Dithering needs the image on your own domain (or served with CORS); otherwise it falls back to pixel blocks.

```tsx
import { PixelReveal } from "animbits/pixel-reveal";

<PixelReveal src="/work/nodi.webp" alt="Nodi coffee bag and mug" className="cover" />
<PixelReveal src="/moodboard.webp" alt="" mode="dither" />
```

**Props**: `src`, `alt`, `mode` (`"pixel"` | `"dither"`), `duration`, `steps`, `startSize`, `threshold`, `wrapperClassName`, `wrapperStyle`, `onRevealed`, and any `<img>` prop

### MaskReveal

An image that wipes in through strips, growing dots or a rough brush stroke when it scrolls into view. Also a real `<img>` underneath.

```tsx
import { MaskReveal } from "animbits/mask-reveal";

<MaskReveal src="/a.webp" alt="" variant="lines" direction="right" />
<MaskReveal src="/b.webp" alt="" variant="shapes" />
<MaskReveal src="/c.webp" alt="" variant="brush" />
```

**Props**: `src`, `alt`, `variant` (`"lines"` | `"shapes"` | `"brush"`), `direction` (`"right"` | `"left"` | `"down"` | `"up"`), `count`, `duration`, `threshold`, `wrapperClassName`, `wrapperStyle`, `onRevealed`, and any `<img>` prop

### BeforeAfter

Drag to compare two images. The divider can be a straight line, a liquid edge that wobbles with how fast you drag and settles like water, or a torn-paper edge. Works with a mouse, a finger, or the arrow keys on the handle (it's a real slider for screen readers).

```tsx
import { BeforeAfter } from "animbits/before-after";

<BeforeAfter
  before="/old-bag.webp" beforeAlt="Plain kraft bag"
  after="/new-bag.webp" afterAlt="New Nodi bag"
  divider="torn"
/>
```

The container takes the before image's shape; give both images the same aspect ratio.

**Props**: `before`, `beforeAlt`, `after`, `afterAlt`, `divider` (`"line"` | `"liquid"` | `"torn"`), `initial`, `beforeLabel`, `afterLabel`, `color`, `ariaLabel`, `className`, `style`, `onChange`

### VideoScrubCard

A card that previews its video on hover. In `"scrub"` mode, moving the pointer sideways picks the moment, like scrubbing a timeline; `"play"` mode plays from the start. On touch screens it plays muted while mostly on screen. Keyboard focus inside the card plays the preview too. The video only downloads once someone hovers.

```tsx
import { VideoScrubCard } from "animbits/video-scrub-card";

<VideoScrubCard src="/reel.mp4" poster="/reel.webp" alt="Walking the promenade at dusk" style={{ aspectRatio: "16 / 9" }}>
  <h3>Padma Riverfront</h3>
</VideoScrubCard>
```

For smooth scrubbing, encode with frequent keyframes, e.g. `ffmpeg -i in.mp4 -an -c:v libx264 -crf 26 -g 6 -movflags +faststart out.mp4`.

**Props**: `src`, `poster`, `alt`, `mode` (`"scrub"` | `"play"`), `playInViewOnTouch`, `progress`, `children`, `className`, `style`

### HoverPreview

Text links that show a floating picture or video while the cursor is over them. The preview trails the cursor, leans when it moves fast, and wipes to the next picture as you go down a list. Nothing shows on touch screens, and keyboard focus shows the preview beside the link.

```tsx
import { HoverPreview } from "animbits/hover-preview";

<HoverPreview width={300}>
  <a href="/work/nodi" data-preview="/work/nodi.webp">Nodi Coffee</a>
  <a href="/work/padma" data-preview="/video/padma.mp4" data-preview-label="Film">Padma Riverfront</a>
</HoverPreview>
```

**Props**: `width`, `aspect`, `radius`, `offset`, `smoothing`, `tilt`, `swap` (`"wipe"` | `"fade"`), `showOnFocus`, `zIndex`, `className`, `style`.

### RingGallery

Pictures on a 3D ring. Drag or swipe to spin it: it keeps turning after a throw and settles on a card. Click a card or use the arrow keys to bring one to the front. It turns slowly when idle.

```tsx
import { RingGallery } from "animbits/ring-gallery";

<RingGallery
  cardWidth={220}
  items={[
    { src: "/work/nodi.webp", alt: "Nodi Coffee bag and mug", caption: "Nodi Coffee" },
    { src: "/work/padma.webp", alt: "Riverfront pavilion", caption: "Padma Riverfront" },
  ]}
/>
```

**Props**: `items` (`src`, `alt`, `caption`), `cardWidth`, `aspect`, `gap`, `radius`, `autoRotate`, `tilt`, `wheel`, `showBack`, `onSelect`, `label`, `className`, `style`.

### DragCanvas

An endless grid of pictures you drag in any direction, with momentum. It wraps around, shrinks a little while dragging, opens a tile on a plain click, and glides a tab-focused tile to the middle.

```tsx
import { DragCanvas } from "animbits/drag-canvas";

<DragCanvas style={{ height: "100vh" }} items={projects.map((p) => ({ src: p.cover, alt: p.title, title: p.title, href: `/work/${p.slug}` }))} />
```

**Props**: `items` (`src`, `alt`, `title`, `href`), `tileWidth`, `aspect`, `gap`, `stagger`, `zoomOnDrag`, `wheel`, `onSelect`, `label`, `className`, `style`.

### LiquidImage

A picture that ripples like liquid under the cursor, with a red/blue split when the cursor moves fast (and, optionally, while the page scrolls). The real `<img>` stays underneath; the GPU only runs while something moves.

```tsx
import { LiquidImage } from "animbits/liquid-image";

<LiquidImage src="/work/jamdani.webp" alt="Jamdani Archive poster" style={{ aspectRatio: "4 / 3" }} />
```

**Props**: `src`, `alt`, `strength`, `radius`, `rgbSplit`, `onScroll`, `rounded`, `className`, `style`.

### ParallaxImage

A picture that moves a little slower than its frame as you scroll. Size the frame with `style` or `className`.

```tsx
import { ParallaxImage } from "animbits/parallax-image";

<ParallaxImage src="/work/padma.webp" alt="Riverfront pavilion" style={{ aspectRatio: "21 / 9" }} speed={0.2} />
```

**Props**: `src`, `alt`, `speed`, `zoom`, `radius`, `srcSet`, `sizes`, `loading`, `className`, `style`.

### Lightbox

A thumbnail grid whose pictures grow into a full-screen view from where they sit. Swipe or arrows to move, swipe down or Escape to close back into the thumbnail, double-tap or pinch to zoom.

```tsx
import { Lightbox } from "animbits/lightbox";

<Lightbox images={[{ src: "/nodi-2400.webp", thumb: "/nodi-600.webp", alt: "Nodi Coffee bag and mug", caption: "Nodi Coffee" }]} />
```

**Props**: `images` (`src`, `thumb`, `alt`, `caption`), `className`, `style`, `thumbClassName`, `thumbAspect`, `backdrop`, `zoom`, `labels`, `zIndex`.

### TestimonialSlider

Client quotes one at a time; the words rise in and a bar shows time to the next. Swipe, drag or arrows; autoplay pauses on hover, focus, off-screen and hidden tabs, with a pause button.

```tsx
import { TestimonialSlider } from "animbits/testimonial-slider";

<TestimonialSlider accent="#f2b705" items={[{ quote: "Online orders tripled before Eid.", name: "Farzana Akter", role: "Founder, Nodi Coffee" }]} />
```

**Props**: `items` (`quote`, `name`, `role`, `avatar`, `extra`), `interval`, `accent`, `quoteClassName`, `labels`, `label`, `className`, `style`.

## Commerce

### Product360

Drag to spin a product through photos or renders taken all the way around it. Flicks keep it spinning briefly, the arrow keys turn it a frame at a time, and it turns once on its own when first seen so people know it spins.

```tsx
import { Product360 } from "animbits/product-360";

<Product360
  src={(i) => `/spin/mug/${String(i + 1).padStart(2, "0")}.webp`}
  count={48}
  alt="Field Mug, turmeric glaze"
  style={{ aspectRatio: "1" }}
/>
```

Frames should go once around, evenly spaced, without repeating the first one. If dragging turns it the wrong way, add `reverse`.

**Props**: `src`, `count`, `alt`, `start`, `sensitivity`, `reverse`, `inertia`, `hint`, `hintLabel`, `className`, `style`, `onFrame`

### flyToCart and CartBadge

`flyToCart()` flies a copy of the product image along an arc into the cart icon and resolves when it lands. `<CartBadge>` bumps whenever its count goes up and tells screen readers the new count.

```tsx
import { flyToCart, CartBadge } from "animbits/fly-to-cart";

const cartRef = useRef<HTMLSpanElement>(null);
const imageRef = useRef<HTMLImageElement>(null);
const [count, setCount] = useState(0);

<CartBadge ref={cartRef} count={count} />

<button
  onClick={async () => {
    await flyToCart({ from: imageRef.current!, to: cartRef.current! });
    setCount((n) => n + 1);
  }}
>
  Add to cart
</button>
```

**flyToCart options**: `from`, `to`, `duration`, `arc`, `endSize`. **CartBadge props**: `count`, `children` (your icon), `color`, `textColor`, `label`, `className`, `style`

### SwatchMorph

Color swatches for a product. Picking one changes the photo with a liquid transition: the new color rises like liquid, or spreads as a blob from the swatch you picked. The swatches are real radio buttons.

```tsx
import { SwatchMorph } from "animbits/swatch-morph";

<SwatchMorph
  alt="Field Mug"
  options={[
    { name: "Turmeric", color: "#F2B705", image: "/mug-turmeric.webp" },
    { name: "Indigo", color: "#1B2A63", image: "/mug-indigo.webp" },
  ]}
/>
```

Shoot every color from the same angle so only the color changes.

**Props**: `options`, `alt`, `value`, `defaultValue`, `onChange`, `transition` (`"fill"` | `"ripple"`), `duration`, `aspectRatio`, `legend`, `showLegend`, `className`, `style`

### ProductLoupe

A magnifier for product photos: a round lens (or the whole photo) follows the cursor. On phones, tap to zoom, drag to look around, tap to zoom out. Keyboard: Enter, arrow keys, Escape. The big image loads on first zoom.

```tsx
import { ProductLoupe } from "animbits/product-loupe";

<ProductLoupe src="/mug-800.webp" zoomSrc="/mug-2400.webp" alt="Field Mug in turmeric glaze" />
```

**Props**: `src`, `alt`, `zoomSrc`, `zoom`, `mode` (`"lens"` | `"inner"`), `lensSize`, `radius`, `className`, `style`.

### Countdown

Split-flap digits counting down to a sale, launch or event. Bangla digits and labels, hours-only mode, and your own message when time is up. Screen readers hear the time left once a minute.

```tsx
import { Countdown } from "animbits/countdown";

<Countdown to="2026-11-11T00:00:00+06:00" completed={<a href="/sale">The sale is on</a>} />
<Countdown to={ends} units={["hours", "minutes", "seconds"]} digits="bn" labels={{ hours: "ঘণ্টা", minutes: "মিনিট", seconds: "সেকেন্ড" }} />
```

**Props**: `to`, `units`, `labels`, `digits` (`"en"` | `"bn"`), `completed`, `onComplete`, `cardColor`, `textColor`, `digitClassName`, `className`, `style`.

### FlipBook

A catalogue, menu or brochure with real page turns: drag from the edge, click either side, or arrow keys. Spreads on wide screens, single pages on phones.

```tsx
import { FlipBook } from "animbits/flip-book";

<FlipBook pageRatio={0.72} label="Café menu"><Cover /><img src="/menu/1.webp" alt="" /><Prices /></FlipBook>
```

**Props**: `children` (pages), `pageRatio`, `mode` (`"auto"` | `"spread"` | `"single"`), `breakpoint`, `duration`, `paper`, `labels`, `onPageChange`, `label`, `className`, `style`.

## Forms

### MagneticButton

A button, link or icon pulled toward the cursor when it comes close, springing back when it leaves; the label moves a little further. Mouse only.

```tsx
import { MagneticButton } from "animbits/magnetic-button";

<MagneticButton className="btn">Start a project</MagneticButton>
<MagneticButton as="a" href="/contact" strength={0.5}>যোগাযোগ</MagneticButton>
```

**Props**: `children`, `as`, `strength`, `innerStrength`, `area`, `className`, `style`; other props pass to the element.

### Accordion

A FAQ list whose answers open with a smooth height change. Built on native `<details>`: works without JavaScript, find-in-page opens the right answer.

```tsx
import { Accordion } from "animbits/accordion";

<Accordion single defaultOpen={[0]} items={[{ title: "How long does a website take?", content: <p>Six to ten weeks.</p> }]} />
```

**Props**: `items` (`title`, `content`), `single`, `defaultOpen`, `duration`, `icon` (`"plus"` | `"chevron"` | `"none"`), `titleClassName`, `contentClassName`, `lineColor`, `className`, `style`.

### MorphTabs

Tabs with a pill or underline that slides to the chosen tab, content sliding in from the direction you moved, and a box that resizes smoothly. Arrow keys, Home and End.

```tsx
import { MorphTabs } from "animbits/morph-tabs";

<MorphTabs indicatorColor="#f2b705" activeTextColor="#111" tabs={[{ label: "Branding", content: <A /> }, { label: "Websites", content: <B /> }]} />
```

**Props**: `tabs`, `defaultIndex`, `index`, `onChange`, `variant` (`"pill"` | `"underline"`), `indicatorColor`, `activeTextColor`, `animateHeight`, `listClassName`, `tabClassName`, `label`, `className`, `style`.

### StepForm

A form in steps: a bar fills as you go, steps slide in, the box resizes. Each step uses the browser's own validation plus your rule; everything stays in one `<form>` so the final FormData has every field.

```tsx
import { StepForm } from "animbits/step-form";

<StepForm onSubmit={(data) => fetch("/api/enquiry", { method: "POST", body: data })} steps={[
  { title: "Project", content: <Needs />, validate: (d) => d.getAll("need").length ? undefined : "Pick at least one." },
  { title: "About you", content: <input name="email" type="email" required /> },
]} />
```

**Props**: `steps` (`title`, `content`, `validate`), `onSubmit`, `done`, `accent`, `labels`, `buttonClassName`, `className`, `style`.

### MorphButton

A submit button that becomes a spinner while work runs, then a check or a cross. It blocks double submits (including Enter in the form) while busy and tells screen readers what happened through a status message.

```tsx
import { MorphButton } from "animbits/morph-button";

// 1. Return a promise from onClick: resolve = check, reject = cross
<MorphButton type="button" onClick={() => saveProfile()}>Save</MorphButton>

// 2. Inside a <form action={…}> (React 19): follows the form's pending state
<form action={subscribe}>
  <MorphButton successText="Subscribed">Subscribe</MorphButton>
</form>

// 3. Control it yourself
<MorphButton status={status}>Send</MorphButton>   // "idle" | "loading" | "success" | "error"
```

With a form action the button shows a check when the action finishes. If your action can fail, pass `status` so it can show the cross.

**Props**: `onClick`, `status`, `shape` (`"circle"` | `"keep"`), `resetAfter`, `loadingText`, `successText`, `errorText`, `color`, `textColor`, `successColor`, `errorColor`, and any `<button>` prop

### AnimatedField

A text field with a floating label and error, hint and success messages that animate in. The label is a real `<label>`; errors set `aria-invalid` and are linked with `aria-describedby`. It uses the browser's own checks (`required`, `type="email"`, `minLength`…) with the browser's messages in place of its pop-up bubble, plus your own `validate`. Errors appear when the user leaves the field; while they type, an error only ever clears.

```tsx
import { AnimatedField } from "animbits/animated-field";

<AnimatedField name="email" type="email" label="Email" required hint="We'll send a confirmation link." showValid />
<AnimatedField
  name="password"
  type="password"
  label="Password"
  required
  validate={(v) => (v.length < 8 ? "Use at least 8 characters." : null)}
/>
<AnimatedField name="district" label="জেলা" />
<AnimatedField name="note" label="Message" multiline rows={4} />
<AnimatedField name="phone" label="Phone" error={serverError} />   // controlled error
```

**Props**: `label`, `hint`, `error`, `success`, `validate`, `nativeValidation`, `showValid`, `multiline`, `rows`, `accent`, `errorColor`, `successColor`, `className`, `inputClassName`, and any `<input>` prop

### RollingNumber

Digits roll to the new value when it changes, such as prices switching from monthly to yearly. Formatting comes from `Intl.NumberFormat`, so currencies, separators and Bangla digits (০–৯) are correct. Screen readers hear the formatted value.

```tsx
import { RollingNumber } from "animbits/rolling-number";

<RollingNumber value={yearly ? 470 : 49} format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />
<RollingNumber value={price} locale="bn-BD" format={{ style: "currency", currency: "BDT" }} lineHeight={1.5} />
```

**Props**: `value`, `locale`, `format`, `duration`, `stagger`, `lineHeight`, `announce`, `className`, `style`

### OTPInput

A one-time-code input with one box per character and a split-flap flip as each is typed. Pasting a whole code fills every box, phone autofill works, and Bangla, Hindi or Arabic digits typed on a local keyboard become 0–9. `status="error"` shakes the boxes; `"success"` hops them.

```tsx
import { OTPInput } from "animbits/otp-input";

<OTPInput length={6} name="code" onComplete={(code) => verify(code)} status={status} />
```

**Props**: `length`, `value`, `onChange`, `onComplete`, `name`, `type` (`"numeric"` | `"alphanumeric"`), `status` (`"idle"` | `"error"` | `"success"`), `mask`, `autoFocus`, `disabled`, `ariaLabel`, `accent`, `errorColor`, `successColor`, `className`, `style`

## Data

### StatChart

A big number that counts up while a small chart draws beside it, when it scrolls into view: a sparkline, a ring, or bars. Screen readers hear the final value and your description.

```tsx
import { StatChart } from "animbits/stat-chart";

<StatChart value={3.4} suffix="×" label="more online orders" variant="spark" data={[12, 14, 13, 19, 25, 31, 40]} />
<StatChart value={182} suffix=" KB" label="first page, of a 500 KB budget" variant="ring" max={500} />
<StatChart value={41} label="cafés stock the beans" variant="bars" data={[4, 9, 15, 22, 30, 41]} />
```

**Props**: `value`, `label`, `variant` (`"spark"` | `"ring"` | `"bars"`), `data`, `max`, `format`, `locale`, `prefix`, `suffix`, `duration`, `color`, `trackColor`, `description`, `className`, `style`

### RouteMap

Routes that draw themselves between stops on a map when it scrolls into view, one after another, lighting up each stop as the line reaches it. Then small vehicles travel back and forth along them. Bring your own map as SVG elements or an image, and place stops in map units or in longitude/latitude with `bounds`. Screen readers get each route as text.

```tsx
import { RouteMap } from "animbits/route-map";

<RouteMap
  title="Night bus routes"
  width={1000}
  height={700}
  map={<path d="M0 520 C300 480 600 600 1000 540" stroke="#1f3a5f" strokeWidth={40} fill="none" />}
  stops={[
    { id: "uttara", label: "Uttara", x: 640, y: 70 },
    { id: "farmgate", label: "Farmgate", x: 520, y: 360 },
    { id: "motijheel", label: "Motijheel", x: 660, y: 560 },
  ]}
  routes={[{ name: "N1", stops: ["uttara", "farmgate", "motijheel"], color: "#f2b705" }]}
/>
```

**Props**: `stops`, `routes`, `title`, `width`, `height`, `bounds`, `map`, `mapImage`, `bend`, `duration`, `travel`, `lineWidth`, `color`, `stopColor`, `labelColor`, `fontSize`, `minLabelSize`, `className`, `style`. Each route: `stops`, `color`, `name`, `dashed`. Each stop: `id`, `label`, `x`/`y` or `lon`/`lat`, `labelSide`.

### LogoWall

A wall of client logos that swap in place a few at a time, so a long client list fits in a small grid. It pauses on hover, off-screen and in background tabs; with reduced motion it stays still. Screen readers get the full list of names once.

```tsx
import { LogoWall } from "animbits/logo-wall";

<LogoWall
  slots={8}
  columns={4}
  logos={[
    { name: "Nodi Coffee", src: "/logos/nodi.svg" },
    { name: "Shapla Health", node: <ShaplaMark /> },
    // …more than slots
  ]}
/>
```

**Props**: `logos`, `slots`, `columns`, `mobileColumns`, `interval`, `transition` (`"flip"` | `"fade"` | `"slide"`), `pauseOnHover`, `cellHeight`, `label`, `className`, `style`

### LogoMarquee

Client or partner logos in endless rows that run in opposite directions, speed up while the page scrolls, slow down on hover and can be dragged. Logos are set to one height, stay grey (or white, or black) until hovered, and become a still grid with reduced motion.

```tsx
import { LogoMarquee } from "animbits/logo-marquee";

<LogoMarquee
  rows={2}
  mono="white"
  logos={[
    { name: "Nodi Coffee", src: "/logos/nodi.svg", href: "/work/nodi" },
    { name: "Riverline", src: "/logos/riverline.svg" },
  ]}
/>
```

Props: `rows`, `speed` (px/s), `direction`, `gap`, `logoHeight`, `logoMaxWidth`, `scrollBoost`, `hoverSpeed` (0 stops), `draggable`, `fade`, `color` (`"hover" | "always" | "never"`), `mono` (`"grey" | "white" | "black"`), `label`. With `mono="white"` or `"black"`, logos become one-colour silhouettes and brighten on hover, which suits dark or light backgrounds; logos with fine inner detail look best with a one-colour version of the file.

### LogoShowcase

A grid of client logos where each opens a small card with a result, a quote and a case-study link. Hover or focus opens it on desktop, a tap on phones; the card glides between logos and the rest dim.

```tsx
import { LogoShowcase } from "animbits/logo-showcase";

<LogoShowcase
  columns={4}
  logos={[
    {
      name: "Nodi Coffee", src: "/logos/nodi.svg", tag: "Brand, online shop",
      stat: { value: "+38%", label: "online sales in six months" },
      quote: "Orders doubled on launch week.", person: "Farhana Akter", role: "Founder",
      href: "/work/nodi",
    },
    { name: "Riverline", src: "/logos/riverline.svg" },
  ]}
/>
```

Props: `columns`, `mobileColumns`, `cellHeight`, `logoHeight`, `logoMaxWidth`, `color`, `mono`, `accent`, `linkLabel`, `label`, `cardClassName`. Logos without a stat, quote or link stay plain.

### LogoOrbit

Your logo in the middle with partner or integration logos circling it on rings that turn at different speeds and in opposite directions. Hovering, focusing or tapping a logo pauses its ring, shows its name and draws a line to it.

```tsx
import { LogoOrbit } from "animbits/logo-orbit";

<LogoOrbit
  center={<img src="/logo.svg" alt="tarapay" width={110} />}
  mono="white"
  logos={[
    { name: "Shapla Bank", src: "/logos/shapla.svg" },
    { name: "Nodi Coffee", src: "/logos/nodi.svg", href: "/partners/nodi" },
  ]}
/>
```

Props: `rings` (1–4), `speed` (degrees per second), `size`, `badgeSize`, `shape` (`"pill"` for wordmarks, `"circle"` for square icons), `showRings`, `beam`, `color`, `mono`, `accent`, `label`. It pauses off-screen and stands still with reduced motion.

### LogoFilter

Client logos with industry tabs. Switching tabs glides the logos that stay into their new places, grows in the new ones and fades out the rest, with a count of how many are shown.

```tsx
import { LogoFilter } from "animbits/logo-filter";

<LogoFilter
  categories={["Food", "Finance", "Travel"]}
  logos={[
    { name: "Nodi Coffee", src: "/logos/nodi.svg", category: "Food" },
    { name: "tarapay", src: "/logos/tara.svg", category: ["Finance", "Tech"] },
  ]}
/>
```

Props: `categories` (tab order), `allLabel` (or `null`), `columns`, `mobileColumns`, `cellHeight`, `logoHeight`, `logoMaxWidth`, `color`, `mono`, `accent`, `countLabel`, `label`.

### DotGlobe

A dotted globe of the world's land with pins and glowing arcs. Drag to turn it; it turns slowly on its own. Pass `focus` to turn it to a city, for example when someone hovers a list of offices. Drawn on a 2D canvas, no WebGL. The land map is built in (a 1° grid from NOAA's public-domain GLOBE data, about 11 KB).

```tsx
import { DotGlobe } from "animbits/dot-globe";

<DotGlobe
  center={[23.81, 90.41]}
  focus={hovered}
  markers={[{ lat: 23.81, lng: 90.41, label: "Dhaka" }, { lat: 51.5, lng: -0.12, label: "London" }]}
  arcs={[{ from: [23.81, 90.41], to: [51.5, -0.12] }]}
/>
```

**Props**: `markers`, `arcs`, `center`, `focus`, `autoRotate`, `density`, `dotSize`, `dotColor`, `markerColor`, `arcColor`, `glow`, `showBack`, `draggable`, `labelClassName`, `label`, `className`, `style`.

### PropertyMap

An interactive map for real-estate sites, with no map library. Plots are colored by status (available, booked, sold); the legend filters them, and clicking one flies the map to it and opens a card with price, size and a link. Price pins work the same way. Use any picture: a site plan, a master plan or a drawn map of the area. Mouse: drag to move, ⌘/Ctrl + scroll or double-click to zoom. Phones: one finger scrolls the page, two fingers move and pinch the map.

```tsx
import { PropertyMap } from "animbits/property-map";

<PropertyMap
  src="/plan.svg" alt="Site plan" width={1600} height={1000}
  plots={[{ id: "A-1", label: "Plot A-1", status: "available", area: "3 katha", price: 9600000,
            points: [[63, 115], [143, 115], [143, 277], [63, 277]], href: "/plots/a-1" }]}
  pins={[{ id: "office", x: 25, y: 430, label: "Sales office" }]}
  statusLabels={{ available: "খালি", booked: "বুকড", sold: "বিক্রি হয়েছে" }}
/>
```

**Props**: `src`, `alt`, `width`, `height`, `plots`, `pins`, `viewHeight`, `statusColors`, `statusLabels`, `legend`, `locale`, `currency`, `formatPrice`, `linkLabel`, `maxZoom`, `onSelect`, `renderCard`, `label`, `className`, `style`. Plot and pin coordinates are in the picture's own pixels.

## Heroes

Ten full-screen hero sliders for property and project pages. They share one engine (autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, a card previewing the next slide, pause on hover and off-screen, crossfade with reduced motion) and differ in the transition. Every one takes the same props, so you can swap between them freely.

```tsx
import { HeroCubeSlider } from "animbits/hero-cube";

<HeroCubeSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\nResidences",
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
  ]}
/>
```

Props:

- `slides`: `{ image, alt?, title, text?, meta?, cta?, label? }[]`, with `\n` in `title` for line breaks.
- Timing: `autoplay` (default `true`), `interval` (ms each slide stays, default `6500`), `duration` (ms the transition takes), `pauseOnHover`, `startIndex`.
- Slow zoom: `kenBurns` (default `true`) and `zoom` (default `0.06`).
- Controls, each `true` by default: `showProgress`, `showPause`, `showArrows`, `showCounter`, `nextCard`. Swipe and arrow keys always work.
- Look: `height`, `shade`, `accent`, `label`, `labels`, `onChange`.

```tsx
<HeroMaskSlider slides={slides} interval={4000} duration={900} showPause={false} showCounter={false} />
```

| Component | Transition |
| --- | --- |
| `HeroMaskSlider` (`animbits/hero-mask`) | A slanted mask sweeps across, led by a thin band of light, while the new image settles from a zoom. |
| `HeroCircleSlider` (`animbits/hero-circle`) | The next image opens as a circle from where you click or swipe, with a ripple ring. |
| `HeroCubeSlider` (`animbits/hero-cube`) | The hero turns like a 3D cube, pulling back mid-turn. |
| `HeroFlipSlider` (`animbits/hero-flip`) | Vertical panels flip over in 3D one after another. |
| `HeroBlindsSlider` (`animbits/hero-blinds`) | Blinds open across the screen, each sliding its slice into place. |
| `HeroTilesSlider` (`animbits/hero-tiles`) | Tiles pop in, rippling outward from where you click. |
| `HeroDoorsSlider` (`animbits/hero-doors`) | The current image swings open like a pair of doors. |
| `HeroParallaxSlider` (`animbits/hero-parallax`) | Slides push across while each image moves at half speed inside its frame. |
| `HeroStackSlider` (`animbits/hero-stack`) | A 3D card stack: the current slide lifts toward you, the next rises from behind. |
| `HeroLiquidSlider` (`animbits/hero-liquid`) | A liquid, noise-driven dissolve with a light colour split (WebGL; crossfades without it). |

## Real estate

### BuildingSelector

Pick a floor on the building itself: hovering or focusing a floor lights it up and shows apartments left and the starting price; sold-out floors are greyed. Floors sweep up when it scrolls into view, and a floor list works with the keyboard.

```tsx
import { BuildingSelector } from "animbits/building-selector";

<BuildingSelector
  image="/meghna/elevation.webp"
  alt="Meghna Heights, front elevation"
  floors={[{ id: "9", label: "Floor 9", points: [[36, 47], [64, 47], [64, 44], [36, 44]], available: 4, total: 6, price: "From ৳3.4Cr" }]}
  onSelect={(f) => console.log(f.id)}
/>
```

Floor `points` are `[x, y]` in % of the image, so the outlines stay put at any size. Props: `color`, `soldColor`, `list`, `labels`.

### PanoramaViewer

A WebGL 360° room viewer for any 2:1 equirectangular photo or render: drag with a fling, pinch or buttons to zoom, full screen, and pulsing hotspots. It turns slowly until touched.

```tsx
import { PanoramaViewer } from "animbits/panorama-viewer";

<PanoramaViewer src="/tours/living-360.webp" alt="Living room, 360° view" hotspots={[{ yaw: 0, pitch: -5, label: "Garden doors" }]} />
```

Props: `yaw`, `pitch`, `fov`, `autoRotate`, `hotspots`, `height`, `labels`. Arrow keys and + / − work once it has focus; Ctrl/⌘ + scroll zooms.

### MortgageCalculator

Four sliders (price, down payment, rate, years); the monthly payment counts to its new value and the ring re-splits loan and interest.

```tsx
import { MortgageCalculator } from "animbits/mortgage-calculator";

<MortgageCalculator price={12000000} downPercent={20} rate={9.5} years={20} />
```

Props: `priceRange`, `format` (taka by default), `colors`, `onChange`, `labels`.

### PropertyCard

A listing card: move across the photo to flip through it (swipe on phones), a heart that pops, price, address, beds, baths and size. The card lifts on hover and is one link.

```tsx
import { PropertyCard } from "animbits/property-card";

<PropertyCard href="/l/1" images={[{ src: "/l/1.webp", alt: "Living room" }]} price="৳3.2Cr" title="Lake-view apartment" address="Gulshan 2" beds={4} baths={3} area="2,650 sq ft" />
```

### FloorPlan

An SVG floor plan whose walls draw themselves in on view; hovering, focusing or tapping a room fills it and shows its name, size and photo in the panel.

```tsx
import { FloorPlan } from "animbits/floor-plan";

<FloorPlan
  viewBox="0 0 1000 700"
  rooms={[{ id: "living", name: "Living", size: "24 m²", points: [[0, 0], [450, 0], [450, 400], [0, 400]], image: "/plan/living.webp" }]}
>
  {/* optional doors and furniture in the same units */}
</FloorPlan>
```

Props: `wall`, `accent`, `panel`, `title`, `summary`, `onSelect`.

### FloorStack

Floors as a 3D stack of plates that spread apart as it scrolls into view. Hover a level to lift it out; choose it to turn the stack and see its plan face-on.

```tsx
import { FloorStack } from "animbits/floor-stack";

<FloorStack levels={[{ id: "g", label: "Ground", plan: "/plans/ground.svg" }, { id: "1", label: "Floor 1", plan: "/plans/typical.svg", facts: ["4 apartments"] }]} />
```

Props: `size`, `gap`, `accent`, `plate`. `plan` can be an image URL or your own element.

### UnitTable

An availability table with bedroom filters, an "available only" switch and sortable columns; rows glide to their new places.

```tsx
import { UnitTable } from "animbits/unit-table";

<UnitTable units={[{ id: "9b", unit: "9B", floor: 9, beds: 3, area: 1850, price: 32500000, status: "available", facing: "Lake" }]} />
```

Props: `format`, `areaUnit`, `availableOnly`, `accent`, `labels`.

## Maps

Interactive maps drawn by [MapLibre GL JS](https://maplibre.org) on [OpenFreeMap](https://openfreemap.org)'s free vector maps. OpenFreeMap needs no API key, has no limit on map views, and allows commercial use.

```bash
npm i animbits maplibre-gl
```

`maplibre-gl` is an optional dependency, so only sites that use the maps install it. Import maps from their own paths (`animbits/map-view`, `animbits/store-locator`, …), not from `"animbits"`. MapLibre is downloaded only when a map is about to scroll into view.

**Map look.** The default is OpenFreeMap's `liberty` style (`dark` when `theme="dark"`); `OPENFREEMAP` lists the others. OpenFreeMap runs on donations with no uptime guarantee, so every map takes `mapStyle` (any MapLibre style URL or object, e.g. MapTiler, Stadia or your own server) and `attribution`. `tileUrl` still works for raster tiles.

**Worker.** MapLibre's worker loads from jsDelivr by default. To host it yourself, copy `node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs` into `public/` and pass `workerUrl="/maplibre-gl-worker.mjs"`.

**Zoom** follows MapLibre: about 11 for a city, 15 for a neighbourhood, 17 for a street.

**Address search.** OpenFreeMap doesn't do search. `DeliveryZones` searches addresses with OpenStreetMap's Nominatim by default. Its [usage policy](https://operations.osmfoundation.org/policies/nominatim/) allows at most one request a second for the whole site and no search-as-you-type, so the component searches only when the form is sent, waits between requests and remembers results. For a busy site, pass your own `geocode` function.

### MapView

```tsx
import { MapView, MapMarker, MapPath } from "animbits/map-view";

<MapView center={[23.7806, 90.4074]} zoom={12} style={{ height: 480 }}>
  <MapMarker position={[23.7461, 90.3742]}><span className="pin" /></MapMarker>
  <MapPath points={[[23.81, 90.41], [23.75, 90.39]]} color="#f2b705" width={4} />
</MapView>
```

Drag, pinch, double-click and keyboard (arrows, + and −) to move. On a scrolling page, `gestures="cooperative"` (the default) zooms only with Ctrl/⌘ + scroll or two fingers. `rotate`, `pitch` and `bearing` turn and tilt the map. A ref gives `flyTo`, `fitBounds`, `project`, `getView` and `maplibre()` (the MapLibre map itself); `useMap()` gives the same inside the map. Also exports `clusterPoints`, `distanceMeters`, `pointInPolygon` and `boundsOf`.

### ContactMap

```tsx
import { ContactMap } from "animbits/contact-map";

<ContactMap name="Oxbow Studio" position={[23.7461, 90.3742]} address="House 12, Road 4, Dhanmondi" />
```

Flies in when it comes into view and drops a pin with a card: Directions, Google Maps and OpenStreetMap links.

### StoreLocator

```tsx
import { StoreLocator } from "animbits/store-locator";

<StoreLocator stores={[{ id: "dh27", name: "Dhanmondi 27", position: [23.7563, 90.3735], hours: "8 am – 11 pm" }]} />
```

A searchable branch list beside the map. "Near me" sorts by distance (location is asked for only then), and nearby pins group when zoomed out.

### DeliveryZones

```tsx
import { DeliveryZones } from "animbits/delivery-zones";

<DeliveryZones
  countryCodes={["bd"]}
  outside={{ fee: 150, time: "3–5 days" }}
  zones={[{ id: "north", name: "Dhaka North", fee: 60, time: "Same day", polygon: [[23.8, 90.355] /* … */] }]}
/>
```

Visitors tap the map, use their location, or search an address to see their zone and delivery charge.

### ListingsMap

```tsx
import { ListingsMap } from "animbits/listings-map";

<ListingsMap
  priceRanges={[{ label: "Under ৳1Cr", max: 10000000 }]}
  listings={[{ id: "l1", position: [23.7935, 90.4152], price: 32000000, title: "Gulshan 2 apartment", type: "Apartment" }]}
/>
```

Price tags that group when zoomed out, type and price filters, and a list that follows the map.

### StoryMap

```tsx
import { StoryMap } from "animbits/story-map";

<StoryMap chapters={[{ id: "a", pin: "2019", title: "Two people, one room", position: [23.7461, 90.3742], zoom: 15 }]} />
```

The map flies between chapters as you scroll, and the route draws itself.

### LiveTracker

```tsx
import { LiveTracker } from "animbits/live-tracker";

<LiveTracker route={route} progress={order.progress} step={2} eta="12 min" detail="Rakib · Order #4821" />
```

A rider glides along the route between your server's updates. It doesn't fetch routes; send the route from your server.

## Effects

### SilkBackground

Flowing satin cloth behind a hero, drawn on the GPU in three colors. It ripples away from the cursor, pauses off-screen and in background tabs, gets lighter on slow phones, and shows one still frame with reduced motion. Without WebGL the colors show as a still gradient.

```tsx
import { SilkBackground } from "animbits/silk-background";

<section style={{ position: "relative", minHeight: "100vh" }}>
  <SilkBackground colors={["#0a0805", "#4a3406", "#f2b705"]} />
  <h1 style={{ position: "relative" }}>Woven in Tangail</h1>
</section>
```

**Props**: `colors` (`[deep, cloth, sheen]`), `speed`, `scale`, `sheen`, `grain`, `lightAngle`, `followMouse`, `quality`, `tier`, `className`.

### HoloCard

A card with a holographic foil that shifts as it tilts toward the cursor or with the phone, for tickets, member passes and team badges. Children marked `data-depth="20"` shift with the tilt so they look raised. CSS only for the foil; iPhones ask for motion permission on the first tap.

```tsx
import { HoloCard } from "animbits/holo-card";

<HoloCard foil="gold" pattern="lines" style={{ width: 260, height: 380 }}>
  <img src="/badge.webp" alt="" />
  <h3 data-depth="18">Rahim Uddin</h3>
</HoloCard>
```

**Props**: `foil` (`"rainbow"` | `"gold"` | `"silver"` | any gradient), `pattern` (`"lines"` | `"dots"` | `"waves"` | `"none"` | image URL), `intensity`, `glare`, `maxTilt`, `radius`, `idle`, `gyro`, `className`, `style`.

### PhysicsTags

Tags, skills or services that drop into a box with real physics, pile up, and can be picked up and thrown. It's a real list, so screen readers and keyboards reach every tag, and links still open with a tap. With reduced motion the tags sit in rows.

```tsx
import { PhysicsTags } from "animbits/physics-tags";

<PhysicsTags height={360} tags={["Branding", "Packaging", { label: "ওয়েবসাইট", color: "#ff8fa3" }, { label: "Shop", href: "/shop" }]} />
```

**Props**: `tags` (string or `{ label, href, color, textColor }`), `height`, `tagClassName`, `color`, `textColor`, `gravity`, `bounce`, `trigger` (`"inView"` | `"mount"`), `label`, `className`, `style`.

### ImageTrail

Pictures that appear along the cursor's path and fade away behind it. Reuses a small pool of images; draws its own loop on touch screens; nothing with reduced motion.

```tsx
import { ImageTrail } from "animbits/image-trail";

<ImageTrail images={["/a.webp", "/b.webp", "/c.webp"]} style={{ minHeight: "100vh" }}><h1>Oxbow studio</h1></ImageTrail>
```

**Props**: `images`, `children`, `size`, `aspect`, `spacing`, `life`, `variant` (`"fade"` | `"drop"` | `"depth"`), `rotate`, `radius`, `autoplayOnTouch`, `className`, `style`.

### FlashlightReveal

A dark surface with a soft light around the cursor that uncovers a hidden layer. The light grows when you move fast and drifts when idle; on phones it follows your finger.

```tsx
import { FlashlightReveal } from "animbits/flashlight-reveal";

<FlashlightReveal reveal={<img src="/night.webp" alt="" />} revealLabel="Underneath: the pavilion at dusk.">
  <div className="dark-panel">Lights out</div>
</FlashlightReveal>
```

**Props**: `children`, `reveal`, `revealLabel`, `size`, `softness`, `grow`, `wander`, `className`, `style`.

## Showpieces

| Component | Import | Extra dependency |
|---|---|---|
| Particle Morph | `animbits/particle-morph` | none (WebGL2) |
| Text Dissolve | `animbits/text-dissolve` | none (WebGL2) |
| Liquid Chrome | `animbits/liquid-chrome` | none (WebGL2) |
| Stacked Cards | `animbits/stacked-cards` | none |

**ParticleMorph**: `words`, `height`, `colors`, `particleCount`, `particleSize`, `interval`, `fontWeight`, `fontFamily`, `mouseRadius`, `mouseForce`, `swirl`, `className`

**TextDissolve**: `text`, `className`, `trigger` (`"scroll"` | `"hover"` | `"loop"`), `glowColor`, `emberColor`, `sparkCount`, `sparkSize`, `spread`, `duration`

**LiquidChrome**: `tint`, `background`, `count`, `speed`, `iridescence`, `followMouse`, `quality`, `className`

**StackedCards**: `children` (top first), `width`, `height`, `visible`, `threshold`, `loop`, `onSwipe`, `label`, `className`

## Utilities

`themeInitScript()` returns a small inline script for `<head>` that sets the saved or system theme before paint (see ThemeToggle).

```ts
import { splitGraphemes, splitWords, usePerformanceTier } from "animbits/utils";

splitGraphemes("ক্ষমা");       // ["ক্ষ", "মা"]: conjuncts and vowel signs stay whole
splitWords("শুভ নববর্ষ!");    // words and the spaces/punctuation between them

const tier = usePerformanceTier(); // "high" or "low", from device hints and a short frame-rate test
```

`splitGraphemes` keeps what a reader sees as one character together: Bangla, Hindi and other Indic conjuncts and vowel signs, and emoji sequences. Splitting with `Array.from` or `split("")` breaks these apart.

`animbits/utils` has no `"use client"`, so you can call `splitGraphemes`, `splitWords` and `morphName` from server components too. `morphName(name)` returns the `view-transition-name` that `<Morph name={name}>` uses, for setting it on your own elements.

All components are client components (`"use client"` is included), clean up after themselves, pause when off-screen and respect `prefers-reduced-motion`.

## License

MIT
