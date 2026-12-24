export type Prop = [name: string, type: string, def: string, desc: string];
export type Doc = {
  id: string;
  name: string;
  group: "Page flow" | "Heroes" | "Real estate" | "Text" | "Scroll" | "Images" | "Commerce" | "Forms" | "Data" | "Logos" | "Maps" | "Effects" | "Showpieces";
  path: string;
  summary: string;
  seeIt?: { href: string; label: string };
  example: string;
  notes?: string[];
  props: Prop[];
};

export const docs: Doc[] = [
  {
    id: "page-transition",
    name: "PageTransition",
    group: "Page flow",
    path: "animbits/page-transition",
    summary:
      "Animated navigation between pages of a Next.js App Router site, using the browser's View Transitions. Wrap any element in <Morph> with the same name on two pages and it moves and resizes between them. Back and forward buttons animate in the right direction.",
    seeIt: { href: "/demo#work", label: "Open any project in Selected work" },
    example: `// app/layout.tsx
import { PageTransition } from "animbits/page-transition";

<PageTransition type="fade">{children}</PageTransition>

// list page
import { Morph, TransitionLink } from "animbits/page-transition";

<TransitionLink href={\`/work/\${p.slug}\`}>
  <Morph as="img" name={\`img-\${p.slug}\`} src={p.image} alt="" />
  <Morph as="h3" name={\`title-\${p.slug}\`}>{p.title}</Morph>
</TransitionLink>

// detail page: same names
<Morph as="h1" name={\`title-\${slug}\`}>{title}</Morph>
<Morph as="img" name={\`img-\${slug}\`} src={image} alt="" />`,
    notes: [
      "Needs Next.js 15 or later. Import it from animbits/page-transition; the main entry doesn't include it.",
      "Browsers without View Transitions get a quick fade through a cover. Reduced motion turns the animation off.",
      "useTransitionRouter() gives push, replace and back for buttons. A Morph name must be unique on each page.",
    ],
    props: [
      ["type", '"fade" | "slide" | "rise" | "wipe" | "none"', '"fade"', "Animation for the whole page."],
      ["duration", "number", "450", "Length in ms."],
      ["easing", "string", "cubic-bezier(0.65, 0, 0.35, 1)", "CSS easing."],
      ["animateHistory", "boolean", "true", "Animate the browser's back and forward buttons."],
      ["maxWait", "number", "1500", "Longest time in ms to hold the old page while the new one loads."],
      ["fallbackColor", "string", "page background", "Cover color in browsers without View Transitions."],
    ],
  },
  {
    id: "context-cursor",
    name: "ContextCursor",
    group: "Page flow",
    path: "animbits/context-cursor",
    summary:
      "A cursor that grows into a labeled bubble over elements you mark with one attribute. Mount it once. It renders nothing on touch-only devices, and text fields keep the normal cursor.",
    seeIt: { href: "/demo#work", label: "Hover a project in Selected work" },
    example: `import { ContextCursor } from "animbits/context-cursor";

<ContextCursor color="#f2b705" textColor="#000" />

<a href="/work/1" data-cursor="View">…</a>
<button data-cursor="Play" data-cursor-stick>…</button>
<a data-cursor="দেখুন" data-cursor-color="#e11d48">…</a>
<iframe data-cursor-hide />`,
    props: [
      ["color", "string", '"#111111"', "Bubble color."],
      ["textColor", "string", '"#ffffff"', "Label color."],
      ["size", "number", "12", "Resting dot diameter in px."],
      ["bubbleSize", "number", "88", "Bubble diameter in px."],
      ["smoothing", "number", "0.22", "0–1, how closely it follows the pointer."],
      ["hideNativeCursor", '"targets" | "always" | "never"', '"targets"', "Where the system cursor is hidden."],
      ["blendMode", '"normal" | "difference"', '"normal"', "Difference inverts what's underneath."],
      ["className", "string", "", "Class for the label text."],
      ["zIndex", "number", "9999", ""],
    ],
  },
  {
    id: "preloader",
    name: "Preloader",
    group: "Page flow",
    path: "animbits/preloader",
    summary:
      "A 0 to 100% counter that follows real loading (web fonts and the page's images), then opens the page with a curtain, split, circle or fade. It shows once per visit, never flashes on later pages, and the page stays visible without JavaScript.",
    seeIt: { href: "/demo", label: "Use “Replay preloader” in the yellow bar" },
    example: `import { Preloader } from "animbits/preloader";

<Preloader exit="curtain" background="#f2b705" color="#000" label="Oxbow" />
<Preloader locale="bn-BD" />   // counts ০ to ১০০`,
    props: [
      ["exit", '"curtain" | "split" | "fade" | "circle"', '"curtain"', "How it leaves."],
      ["background", "string", '"#000000"', ""],
      ["color", "string", '"#ffffff"', ""],
      ["counter", "boolean", "true", "Show the number."],
      ["locale", "string", '"en-US"', "Digits of the counter."],
      ["label", "ReactNode", "", "Small text above the counter."],
      ["children", "ReactNode", "", "Your own content instead of the label."],
      ["minDuration", "number", "1200", "Shortest time on screen, in ms."],
      ["maxDuration", "number", "8000", "Longest time on screen, in ms."],
      ["waitForImages", "boolean", "true", ""],
      ["waitForFonts", "boolean", "true", ""],
      ["oncePerSession", "boolean", "true", "Only on the first page view of a visit."],
      ["onComplete", "() => void", "", "After the exit animation."],
    ],
  },
  {
    id: "section-minimap",
    name: "SectionMinimap",
    group: "Page flow",
    path: "animbits/section-minimap",
    summary:
      "A slim rail at the edge of the screen with one segment per section, sized to the section. Segments fill as you read, and each one is a real link that jumps to its section and moves focus there. Visible over light and dark sections.",
    seeIt: { href: "/demo", label: "The rail on the right of the homepage (wide screens)" },
    example: `import { SectionMinimap } from "animbits/section-minimap";

<SectionMinimap labels="active" />

<section id="work" data-minimap-label="Work">…</section>
<section id="studio" aria-label="Studio">…</section>   // or its first heading`,
    props: [
      ["selector", "string", '"section[id]"', "Which elements are sections. Each needs an id."],
      ["side", '"left" | "right"', '"right"', ""],
      ["color", "string", '"#ffffff"', "Fill and labels."],
      ["trackColor", "string", "grey", "Unfilled part."],
      ["blendMode", '"difference" | "normal"', '"difference"', "Difference stays visible on light and dark."],
      ["labels", '"hover" | "always" | "active"', '"hover"', "When labels show."],
      ["height", "string", '"50vh"', "Height of the rail."],
      ["hideBelow", "number", "640", "Hide on narrow screens. 0 = never."],
      ["ariaLabel", "string", '"Sections"', ""],
    ],
  },
  {
    id: "scroll-story",
    name: "ScrollStory",
    group: "Scroll",
    path: "animbits/scroll-story",
    summary:
      "Text steps scroll past while the media beside them stays pinned and changes with each step. On phones the media pins to the top and the text scrolls beneath it. Muted videos in the active step play; the rest pause.",
    seeIt: { href: "/demo#process", label: "How we work" },
    example: `import { ScrollStory, ScrollStep } from "animbits/scroll-story";

<ScrollStory transition="clip">
  <ScrollStep media={<img src="/farm.webp" alt="Coffee farm" />}>
    <h3>Listen</h3>
    <p>…</p>
  </ScrollStep>
  <ScrollStep media={<video src="/roast.mp4" muted loop playsInline />}>
    <h3>Draw</h3>
  </ScrollStep>
</ScrollStory>`,
    props: [
      ["transition", '"fade" | "slide" | "zoom" | "clip"', '"fade"', "How the media changes."],
      ["side", '"left" | "right"', '"right"', "Side of the media on wide screens."],
      ["duration", "number", "600", "Media change in ms."],
      ["top", "string", '"10vh"', "Distance of the pinned media from the top."],
      ["mediaHeight", "string", '"80vh"', ""],
      ["stepHeight", "string", '"90vh"', "Minimum height of each step."],
      ["breakpoint", "number", "768", "Below this width the phone layout is used."],
      ["mobileMediaHeight", "string", '"45vh"', ""],
      ["dimInactive", "number", "0.3", "Opacity of inactive steps."],
      ["onStepChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "frame-scrub",
    name: "FrameScrub",
    group: "Scroll",
    path: "animbits/frame-scrub",
    summary:
      "Plays an image sequence frame by frame as the page scrolls. Frames load coarse to fine, so any scroll position shows a nearby frame almost at once. Phones can get their own smaller frame set, and slow devices load every second frame.",
    seeIt: { href: "/demo#process", label: "The Field Mug, after How we work" },
    example: `import { FrameScrub } from "animbits/frame-scrub";

const pad = (i: number) => String(i + 1).padStart(3, "0");

<FrameScrub
  src={(i) => \`/frames/desktop/\${pad(i)}.webp\`}
  count={120}
  mobile={{ src: (i) => \`/frames/mobile/\${pad(i)}.webp\`, count: 60 }}
  scrollLength="320vh"
  alt="The mug turning"
>
  <h2 style={{ opacity: "calc(1 - var(--frame-progress) * 3)" }}>Overlay</h2>
</FrameScrub>`,
    notes: ["Loaded frames stay in memory: about 100–150 WebP frames at 1600px for desktop, half that for phones."],
    props: [
      ["src", "(i) => string", "", "URL of frame i, from 0."],
      ["count", "number", "", "Number of frames."],
      ["mobile", "{ src, count }", "", "Smaller set for narrow screens."],
      ["breakpoint", "number", "768", ""],
      ["scrollLength", "string", '"300vh"', "Scrolling that plays the whole sequence."],
      ["fit", '"cover" | "contain"', '"cover"', ""],
      ["background", "string", '"#000"', ""],
      ["smoothing", "number", "0.25", "1 follows the scroll exactly."],
      ["lowTierStep", "number", "2", "On slow devices, load every Nth frame."],
      ["tier", '"high" | "low"', "detected", "Force a version."],
      ["alt", "string", "", "Description for screen readers."],
      ["onProgress", "(p) => void", "", "0–1 as you scroll."],
    ],
  },
  {
    id: "scroll-timeline",
    name: "ScrollTimeline",
    group: "Scroll",
    path: "animbits/scroll-timeline",
    summary:
      "A timeline whose line draws itself as you scroll and lights up each milestone it reaches. On wide screens milestones alternate sides and the line swings between them; on phones they stack on one side.",
    seeIt: { href: "/demo#studio", label: "Seven years in Dhaka" },
    example: `import { ScrollTimeline, Milestone } from "animbits/scroll-timeline";

<ScrollTimeline color="#000">
  <Milestone label="2019" title="Two people, one room">A rented room in Dhanmondi.</Milestone>
  <Milestone label="২০২৩" title="বাংলা ম্যাগাজিন">…</Milestone>
</ScrollTimeline>`,
    props: [
      ["layout", '"alternate" | "left"', '"alternate"', ""],
      ["breakpoint", "number", "768", "Below this, alternate becomes left."],
      ["bend", "number", "56", "How far the line swings between milestones, px."],
      ["color / trackColor", "string", "", "Drawn line and line to come."],
      ["lineWidth / dotSize", "number", "3 / 14", ""],
      ["dotFill", "string", '"#ffffff"', "Match your background."],
      ["readingLine", "number", "0.6", "Where the line's tip sits on screen, 0–1."],
      ["reveal", "boolean", "true", "Fade milestones in as they're reached."],
    ],
  },
  {
    id: "scroll-velocity-text",
    name: "ScrollVelocityText",
    group: "Scroll",
    path: "animbits/scroll-velocity-text",
    summary:
      "A marquee that runs on its own, speeds up as you scroll, reverses when you scroll up and leans with the speed. Screen readers hear the content once; with reduced motion it stands still.",
    seeIt: { href: "/demo#work", label: "The yellow band under the hero" },
    example: `import { ScrollVelocityText } from "animbits/scroll-velocity-text";

<ScrollVelocityText separator="✳">Brand identity · Websites · Motion</ScrollVelocityText>
<ScrollVelocityText direction={-1}>
  <span lang="bn">ব্র্যান্ড · ওয়েবসাইট · মোশন</span>
</ScrollVelocityText>`,
    props: [
      ["speed", "number", "60", "px per second when still."],
      ["direction", "1 | -1", "1", "1 moves left."],
      ["velocityFactor", "number", "0.006", "How much scrolling adds."],
      ["maxSkew", "number", "8", "Lean in degrees."],
      ["gap", "string", '"0.5em"', ""],
      ["separator", "ReactNode", "", ""],
      ["label", "string", "", "What screen readers hear instead of the content."],
    ],
  },
  {
    id: "pixel-reveal",
    name: "PixelReveal",
    group: "Images",
    path: "animbits/pixel-reveal",
    summary:
      "An image that resolves from big pixel blocks, or from dithering with few colors, when it scrolls into view. It renders a real <img>, so alt, sizes, srcSet, loading and className work as usual. Dithering needs images from your own domain or served with CORS; otherwise it falls back to pixel blocks.",
    seeIt: { href: "/demo#work", label: "Selected work, as the projects scroll in" },
    example: `import { PixelReveal } from "animbits/pixel-reveal";

<PixelReveal src="/work/nodi.webp" alt="Nodi bag and mug" />
<PixelReveal src="/moodboard.webp" alt="" mode="dither" duration={1500} />`,
    props: [
      ["src / alt", "string", "", "Required, like any image."],
      ["mode", '"pixel" | "dither"', '"pixel"', ""],
      ["duration", "number", "1200", "ms"],
      ["steps", "number", "8", "From coarse to sharp."],
      ["startSize", "number", "48", "First block size, px."],
      ["threshold", "number", "0.25", "How much must be visible to start."],
      ["wrapperClassName / wrapperStyle", "", "", "For the wrapper span."],
      ["onRevealed", "() => void", "", ""],
      ["…img props", "", "", "className, style, sizes, loading…"],
    ],
  },
  {
    id: "mask-reveal",
    name: "MaskReveal",
    group: "Images",
    path: "animbits/mask-reveal",
    summary: "An image that wipes in through strips, growing dots or a rough brush stroke when it scrolls into view. A real <img> sits underneath.",
    seeIt: { href: "/demo/work/nodi-coffee", label: "The gallery on the Nodi Coffee case study" },
    example: `import { MaskReveal } from "animbits/mask-reveal";

<MaskReveal src="/a.webp" alt="" variant="lines" direction="right" />
<MaskReveal src="/b.webp" alt="" variant="shapes" />
<MaskReveal src="/c.webp" alt="" variant="brush" />`,
    props: [
      ["src / alt", "string", "", ""],
      ["variant", '"lines" | "shapes" | "brush"', '"lines"', ""],
      ["direction", '"right" | "left" | "down" | "up"', '"right"', ""],
      ["count", "number", "7 / 10", "Strips, or columns of dots."],
      ["duration", "number", "1100", "ms"],
      ["threshold", "number", "0.3", ""],
      ["onRevealed", "() => void", "", ""],
      ["…img props", "", "", ""],
    ],
  },
  {
    id: "before-after",
    name: "BeforeAfter",
    group: "Images",
    path: "animbits/before-after",
    summary:
      "Drag to compare two images. The divider can be a straight line, a liquid edge that wobbles with how fast you drag, or a torn-paper edge. Works with a mouse, a finger, or the arrow keys on the handle, which is a real slider for screen readers.",
    seeIt: { href: "/demo/work/nodi-coffee", label: "Nodi Coffee case study" },
    example: `import { BeforeAfter } from "animbits/before-after";

<BeforeAfter
  before="/old.webp" beforeAlt="Plain kraft bag"
  after="/new.webp" afterAlt="New Nodi bag"
  divider="torn"
/>`,
    notes: ["The container takes the before image's shape; give both images the same aspect ratio."],
    props: [
      ["before / after", "string", "", "Image URLs."],
      ["beforeAlt / afterAlt", "string", "", ""],
      ["divider", '"line" | "liquid" | "torn"', '"liquid"', ""],
      ["initial", "number", "50", "Start position, percent."],
      ["beforeLabel / afterLabel", "ReactNode", '"Before" / "After"', "null hides one."],
      ["color", "string", '"#ffffff"', "Handle."],
      ["ariaLabel", "string", "", ""],
      ["onChange", "(percent) => void", "", ""],
    ],
  },
  {
    id: "video-scrub-card",
    name: "VideoScrubCard",
    group: "Images",
    path: "animbits/video-scrub-card",
    summary:
      "A card that previews its video on hover. In scrub mode, moving the pointer sideways picks the moment; play mode plays from the start. On touch screens it plays muted while mostly on screen, and keyboard focus inside it plays it too. The video only downloads once someone hovers.",
    seeIt: { href: "/demo/work/padma-riverfront", label: "Padma Riverfront case study" },
    example: `import { VideoScrubCard } from "animbits/video-scrub-card";

<VideoScrubCard src="/walk.mp4" poster="/walk.webp" alt="Walking around the villa" style={{ aspectRatio: "16 / 9" }}>
  <h3>Walk the promenade</h3>
</VideoScrubCard>`,
    notes: ["For smooth scrubbing, encode with frequent keyframes: ffmpeg -i in.mp4 -an -c:v libx264 -crf 26 -g 6 -movflags +faststart out.mp4"],
    props: [
      ["src / poster / alt", "string", "", ""],
      ["mode", '"scrub" | "play"', '"scrub"', ""],
      ["playInViewOnTouch", "boolean", "true", ""],
      ["progress", "boolean", "true", "Thin bar while previewing."],
      ["children", "ReactNode", "", "Content over the card."],
    ],
  },
  {
    id: "product-360",
    name: "Product360",
    group: "Commerce",
    path: "animbits/product-360",
    summary:
      "Drag to spin a product through photos or renders taken all the way around it. Flicks keep it turning briefly, the arrow keys turn it a frame at a time, and it turns once on its own when first seen so people know it spins.",
    seeIt: { href: "/demo/work/nodi-coffee", label: "Try the shop on the Nodi Coffee case study" },
    example: `import { Product360 } from "animbits/product-360";

<Product360
  src={(i) => \`/spin/mug/\${String(i + 1).padStart(2, "0")}.webp\`}
  count={48}
  alt="Field Mug"
  style={{ aspectRatio: "1" }}
/>`,
    notes: ["Frames go once around, evenly spaced, without repeating the first. Add reverse if dragging turns it the wrong way."],
    props: [
      ["src", "(i) => string", "", ""],
      ["count / alt", "number / string", "", ""],
      ["start", "number", "0", "First frame."],
      ["sensitivity", "number", "12", "Pixels of dragging per frame."],
      ["reverse", "boolean", "false", ""],
      ["inertia", "boolean", "true", "Keep turning after a flick."],
      ["hint / hintLabel", "boolean / string", 'true / "Drag to spin"', "One turn when first seen."],
      ["onFrame", "(i) => void", "", ""],
    ],
  },
  {
    id: "fly-to-cart",
    name: "FlyToCart",
    group: "Commerce",
    path: "animbits/fly-to-cart",
    summary:
      "flyToCart() flies a copy of the product image along an arc into the cart icon and resolves when it lands. <CartBadge> bumps whenever its count goes up and tells screen readers the new count. Canvases and videos are copied as still images.",
    seeIt: { href: "/demo/work/nodi-coffee", label: "Add to cart in the Nodi shop" },
    example: `import { flyToCart, CartBadge } from "animbits/fly-to-cart";

<CartBadge ref={cartRef} count={count} />

<button onClick={async () => {
  await flyToCart({ from: imageRef.current!, to: cartRef.current! });
  setCount((n) => n + 1);
}}>Add to cart</button>`,
    props: [
      ["flyToCart({ from, to })", "Element", "", "Required."],
      ["duration", "number", "750", "ms"],
      ["arc", "number", "0.35", "Height of the arc."],
      ["endSize", "number", "28", "Size when it lands, px."],
      ["CartBadge count", "number", "", "Bumps when it goes up."],
      ["CartBadge children / color / textColor / label", "", "", "Icon, colors, screen-reader text."],
    ],
  },
  {
    id: "swatch-morph",
    name: "SwatchMorph",
    group: "Commerce",
    path: "animbits/swatch-morph",
    summary:
      "Color swatches for a product. Picking one changes the photo with a liquid transition: the new color rises like liquid, or spreads as a blob from the swatch you picked. The swatches are real radio buttons.",
    seeIt: { href: "/demo/work/nodi-coffee", label: "Four glazes in the Nodi shop" },
    example: `import { SwatchMorph } from "animbits/swatch-morph";

<SwatchMorph
  alt="Field Mug"
  options={[
    { name: "Turmeric", color: "#F2B705", image: "/mug-turmeric.webp" },
    { name: "Indigo", color: "#1B2A63", image: "/mug-indigo.webp" },
  ]}
/>`,
    notes: ["Shoot every color from the same angle so only the color changes."],
    props: [
      ["options", "{ name, color, image }[]", "", ""],
      ["alt", "string", "", "The color name is added."],
      ["value / defaultValue / onChange", "", "", "Controlled or not."],
      ["transition", '"fill" | "ripple"', '"fill"', ""],
      ["duration", "number", "900", "ms"],
      ["aspectRatio", "string", '"1"', ""],
      ["legend / showLegend", "ReactNode / boolean", '"Color" / false', ""],
    ],
  },
  {
    id: "morph-button",
    name: "MorphButton",
    group: "Forms",
    path: "animbits/morph-button",
    summary:
      "A submit button that becomes a spinner while work runs, then a check or a cross. It blocks double submits while busy and tells screen readers what happened.",
    seeIt: { href: "/demo#contact", label: "Send the contact form" },
    example: `import { MorphButton } from "animbits/morph-button";

// a promise: resolve = check, reject = cross
<MorphButton type="button" onClick={() => save()}>Save</MorphButton>

// inside <form action={…}> it follows the form (React 19)
<form action={subscribe}><MorphButton>Subscribe</MorphButton></form>

// or control it
<MorphButton status={status}>Send</MorphButton>`,
    props: [
      ["onClick", "(e) => unknown", "", "Return a promise to drive the states."],
      ["status", '"idle" | "loading" | "success" | "error"', "", "Control the state yourself."],
      ["shape", '"circle" | "keep"', '"circle"', "Shrink to a circle while busy."],
      ["resetAfter", "number", "2000", "Back to the label after this many ms."],
      ["loadingText / successText / errorText", "string", "", "What screen readers hear."],
      ["color / textColor / successColor / errorColor", "string", "", ""],
      ["…button props", "", "", "type, disabled, form, and so on."],
    ],
  },
  {
    id: "animated-field",
    name: "AnimatedField",
    group: "Forms",
    path: "animbits/animated-field",
    summary:
      "A text field with a floating label and error, hint and success messages that animate in. Uses the browser's checks with its own messages in place of the pop-up bubble, plus your validate. Errors appear when you leave the field; while you type, they only ever clear.",
    seeIt: { href: "/demo#contact", label: "Tell us about your project" },
    example: `import { AnimatedField } from "animbits/animated-field";

<AnimatedField name="email" type="email" label="Email" required showValid />
<AnimatedField name="city" label="শহর" hint="City, optional" />
<AnimatedField
  name="message"
  label="Message"
  multiline
  validate={(v) => (v.length < 20 ? "A sentence or two, please." : null)}
/>`,
    props: [
      ["label", "ReactNode", "", "Floats up when focused or filled."],
      ["hint", "ReactNode", "", "Help text, read with the field."],
      ["error", "string | null", "", "Controlled error."],
      ["success", "boolean | string", "", "Success state or message."],
      ["validate", "(value) => string | null", "", "Your check."],
      ["nativeValidation", "boolean", "true", "Use required, type, minLength…"],
      ["showValid", "boolean", "false", "Check mark once valid."],
      ["multiline / rows", "boolean / number", "false / 4", "Textarea."],
      ["accent / errorColor / successColor", "string", "", ""],
      ["…input props", "", "", ""],
    ],
  },
  {
    id: "rolling-number",
    name: "RollingNumber",
    group: "Forms",
    path: "animbits/rolling-number",
    summary:
      "Digits roll to the new value when it changes. Formatting comes from Intl.NumberFormat, so currencies, separators and Bangla digits are correct, and screen readers hear the formatted value once.",
    seeIt: { href: "/demo#pricing", label: "Switch Monthly/Yearly or dollars/টাকা" },
    example: `import { RollingNumber } from "animbits/rolling-number";

<RollingNumber value={yearly ? 4900 : 490} format={{ style: "currency", currency: "USD" }} />
<RollingNumber value={price} locale="bn-BD" format={{ style: "currency", currency: "BDT" }} lineHeight={1.45} />`,
    props: [
      ["value", "number", "", ""],
      ["locale", "string", '"en-US"', '"bn-BD" gives ০–৯.'],
      ["format", "Intl.NumberFormatOptions", "", "Currency, decimals, compact…"],
      ["duration", "number", "700", "ms"],
      ["stagger", "number", "40", "Delay per digit from the right, ms."],
      ["lineHeight", "number", "1.3", "Raise for tall scripts."],
      ["announce", "boolean", "true", "Announce changes to screen readers."],
    ],
  },
  {
    id: "otp-input",
    name: "OTPInput",
    group: "Forms",
    path: "animbits/otp-input",
    summary:
      "A one-time-code input with one box per character and a split-flap flip as each is typed. Pasting a whole code fills every box, phone autofill works, and Bangla, Hindi or Arabic digits become 0–9. status=\"error\" shakes the boxes; \"success\" hops them.",
    seeIt: { href: "/demo/work/shapla-health", label: "Try the sign-in on the Shapla Health case study" },
    example: `import { OTPInput } from "animbits/otp-input";

<OTPInput length={6} name="code" status={status} onComplete={(code) => verify(code)} />`,
    props: [
      ["length", "number", "6", ""],
      ["value / onChange", "", "", "Controlled or not."],
      ["onComplete", "(code) => void", "", "When every box is filled."],
      ["name", "string", "", "Submitted with forms."],
      ["type", '"numeric" | "alphanumeric"', '"numeric"', ""],
      ["status", '"idle" | "error" | "success"', '"idle"', ""],
      ["mask", "boolean", "false", "Dots instead of characters."],
      ["autoFocus / disabled / ariaLabel", "", "", ""],
      ["accent / errorColor / successColor", "string", "", ""],
    ],
  },
  {
    id: "stat-chart",
    name: "StatChart",
    group: "Data",
    path: "animbits/stat-chart",
    summary:
      "A big number that counts up while a small chart draws beside it, when it scrolls into view: a sparkline, a ring or bars. Screen readers hear the final value and your description.",
    seeIt: { href: "/demo/work/nodi-coffee", label: "Results on the Nodi Coffee case study" },
    example: `import { StatChart } from "animbits/stat-chart";

<StatChart value={3.4} suffix="×" label="more online orders" variant="spark" data={[12, 17, 21, 27, 41]} />
<StatChart value={182} suffix=" KB" label="of a 500 KB budget" variant="ring" max={500} />
<StatChart value={41} label="cafés" variant="bars" data={[3, 12, 27, 41]} />`,
    props: [
      ["value / label", "number / ReactNode", "", ""],
      ["variant", '"spark" | "ring" | "bars"', '"spark"', ""],
      ["data", "number[]", "", "For spark and bars."],
      ["max", "number", "100", "For the ring."],
      ["format / locale / prefix / suffix", "", "", ""],
      ["duration", "number", "1400", "ms"],
      ["color / trackColor", "string", "", ""],
      ["description", "string", "", "Extra sentence for screen readers."],
    ],
  },
  {
    id: "route-map",
    name: "RouteMap",
    group: "Data",
    path: "animbits/route-map",
    summary:
      "Routes that draw themselves between stops on a map when it scrolls into view, one after another, lighting up each stop as the line reaches it; then small vehicles travel along them. Bring your own map as SVG elements or an image, and place stops in map units or longitude/latitude. Screen readers get each route as text.",
    seeIt: { href: "/demo/work/night-bus", label: "Night Bus case study" },
    example: `import { RouteMap } from "animbits/route-map";

<RouteMap
  title="Night bus routes"
  map={<path d="M0 520 C300 480 600 600 1000 540" stroke="#1f3a5f" strokeWidth={40} fill="none" />}
  stops={[
    { id: "uttara", label: "Uttara", x: 640, y: 70 },
    { id: "farmgate", label: "Farmgate", x: 520, y: 360 },
  ]}
  routes={[{ name: "N1", stops: ["uttara", "farmgate"], color: "#f2b705" }]}
/>`,
    props: [
      ["stops", "{ id, label, x, y | lon, lat, labelSide }[]", "", ""],
      ["routes", "{ stops, color, name, dashed }[]", "", ""],
      ["title", "string", "", "Accessible name."],
      ["width / height", "number", "1000 / 700", "Map units."],
      ["bounds", "[west, south, east, north]", "", "For lon/lat stops."],
      ["map / mapImage", "ReactNode / string", "", "Your map."],
      ["bend", "number", "0.18", "How much legs curve."],
      ["duration", "number", "1400", "ms per route."],
      ["travel", "boolean", "true", "Vehicles after drawing."],
      ["lineWidth / color / stopColor / labelColor", "", "", ""],
      ["fontSize / minLabelSize", "number", "22 / 12", "Labels stay readable on phones."],
    ],
  },
  {
    id: "logo-wall",
    name: "LogoWall",
    group: "Logos",
    path: "animbits/logo-wall",
    summary:
      "A wall of client logos that swap in place a few at a time, so a long client list fits in a small grid. It pauses on hover, off-screen and in background tabs, and stays still with reduced motion. Screen readers get the full list of names once.",
    seeIt: { href: "/demo#studio", label: "People we have worked with" },
    example: `import { LogoWall } from "animbits/logo-wall";

<LogoWall
  slots={8}
  columns={4}
  logos={[
    { name: "Nodi Coffee", src: "/logos/nodi.svg" },
    { name: "Shapla Health", node: <ShaplaMark /> },
  ]}
/>`,
    props: [
      ["logos", "{ name, src | node }[]", "", "More than slots, so some can rotate in."],
      ["slots", "number", "8", ""],
      ["columns / mobileColumns", "number", "4 / 2", ""],
      ["interval", "number", "2200", "ms between swaps."],
      ["transition", '"flip" | "fade" | "slide"', '"flip"', ""],
      ["pauseOnHover", "boolean", "true", ""],
      ["cellHeight", "string", '"120px"', ""],
      ["label", "string", '"Clients"', "Name of the list for screen readers."],
    ],
  },
  {
    id: "particle-morph",
    name: "ParticleMorph",
    group: "Showpieces",
    path: "animbits/particle-morph",
    summary: "Thousands of particles form a word, scatter from the cursor and swirl into the next word. WebGL2.",
    seeIt: { href: "/demo", label: "The hero" },
    example: `import { ParticleMorph } from "animbits/particle-morph";

<ParticleMorph words={["Oxbow", "Design", "Code"]} colors={["#f2b705", "#ffffff"]} />`,
    props: [
      ["words", "string[]", "", ""],
      ["colors", "[string, string]", "", "Gradient of the particles."],
      ["height", "number | string", "320", ""],
      ["particleCount", "number", "12000", ""],
      ["particleSize", "number", "2.8", ""],
      ["interval", "number", "3200", "ms per word."],
      ["fontFamily / fontWeight", "string / number", "", ""],
      ["mouseRadius / mouseForce / swirl", "number", "", ""],
    ],
  },
  {
    id: "text-dissolve",
    name: "TextDissolve",
    group: "Showpieces",
    path: "animbits/text-dissolve",
    summary: "Text burns away with a glowing edge and rising sparks, on scroll, on hover or on a loop. WebGL2.",
    seeIt: { href: "/demo#contact", label: "Hover “animbits.” in the footer" },
    example: `import { TextDissolve } from "animbits/text-dissolve";

<TextDissolve text="animbits." trigger="hover" glowColor="#f2b705" />`,
    props: [
      ["text", "string", "", ""],
      ["trigger", '"scroll" | "hover" | "loop"', '"scroll"', ""],
      ["glowColor / emberColor", "string", "", ""],
      ["sparkCount / sparkSize / spread", "number", "", ""],
      ["duration", "number", "1.6", "Seconds."],
    ],
  },
  {
    id: "liquid-chrome",
    name: "LiquidChrome",
    group: "Showpieces",
    path: "animbits/liquid-chrome",
    summary: "Blobs of liquid metal that merge, split and reflect, following the cursor. WebGL2.",
    example: `import { LiquidChrome } from "animbits/liquid-chrome";

<div style={{ height: 420 }}><LiquidChrome tint="#f2b705" /></div>`,
    props: [
      ["tint", "string", '"#ffffff"', ""],
      ["background", "string", '"#0a0a12"', ""],
      ["count", "number", "5", "Number of blobs."],
      ["speed", "number", "1", ""],
      ["iridescence", "number", "0.35", ""],
      ["followMouse", "boolean", "true", ""],
      ["quality", "number", "0.6", "Render scale."],
    ],
  },
  {
    id: "stacked-cards",
    name: "StackedCards",
    group: "Showpieces",
    path: "animbits/stacked-cards",
    summary: "A stack of cards you swipe away with the mouse, a finger or the arrow keys.",
    example: `import { StackedCards } from "animbits/stacked-cards";

<StackedCards width={300} height={400}>
  <img src="/a.webp" alt="" />
  <img src="/b.webp" alt="" />
</StackedCards>`,
    props: [
      ["children", "ReactNode", "", "Cards, top first."],
      ["width / height", "number", "300 / 400", ""],
      ["visible", "number", "3", "Cards shown in the stack."],
      ["threshold", "number", "110", "Drag distance to throw a card."],
      ["loop", "boolean", "true", ""],
      ["onSwipe", "(index, direction) => void", "", ""],
      ["label", "string", '"Card stack"', "Accessible name."],
    ],
  },
  {
    id: "hover-preview",
    name: "HoverPreview",
    group: "Images",
    path: "animbits/hover-preview",
    summary:
      "Text links that show a floating picture or video while the cursor is over them. The preview trails the cursor, leans when it moves fast, and wipes to the next picture as you go down a list. It warms the image cache before the first hover and stays on screen near the edges.",
    example: `import { HoverPreview } from "animbits/hover-preview";

<HoverPreview width={300}>
  <a href="/work/nodi" data-preview="/work/nodi.webp">Nodi Coffee</a>
  <a href="/work/padma" data-preview="/video/padma.mp4" data-preview-label="Film">
    Padma Riverfront
  </a>
</HoverPreview>`,
    notes: [
      "Any element inside with data-preview gets a preview; .mp4, .webm and .mov play muted on a loop.",
      "Touch screens show nothing, so links behave as normal. Keyboard focus shows the preview beside the link.",
    ],
    props: [
      ["children", "ReactNode", "", "Content with [data-preview] elements."],
      ["width", "number", "320", "Preview width in px."],
      ["aspect", "string", '"4 / 3"', "Preview aspect ratio."],
      ["radius", "number", "10", "Corner radius in px."],
      ["offset", "[x, y]", "[24, -24]", "Position relative to the cursor."],
      ["smoothing", "number", "0.16", "0–1, how closely it follows (1 = no lag)."],
      ["tilt", "number", "10", "Max lean in degrees when moving fast."],
      ["swap", '"wipe" | "fade"', '"wipe"', "How the next picture replaces the last."],
      ["showOnFocus", "boolean", "true", "Show beside a keyboard-focused link."],
      ["zIndex", "number", "60", ""],
    ],
  },
  {
    id: "silk-background",
    name: "SilkBackground",
    group: "Effects",
    path: "animbits/silk-background",
    summary:
      "Flowing satin cloth behind a hero, drawn on the GPU in three colors you choose. The cloth ripples away from the cursor. It pauses off-screen and in background tabs, slow phones get a lighter version, and reduced motion shows one still frame.",
    example: `import { SilkBackground } from "animbits/silk-background";

<section style={{ position: "relative", minHeight: "100vh" }}>
  <SilkBackground colors={["#0a0805", "#4a3406", "#f2b705"]} />
  <h1 style={{ position: "relative" }}>Woven in Tangail</h1>
</section>`,
    notes: ["It fills its nearest positioned parent. Without WebGL the same colors show as a still gradient."],
    props: [
      ["colors", "[deep, cloth, sheen]", '["#0a0805", "#4a3406", "#f2b705"]', "Folds, cloth and shine colors."],
      ["speed", "number", "1", "0 = still."],
      ["scale", "number", "1.4", "Fold size (0.5–3, smaller = bigger drapes)."],
      ["sheen", "number", "0.8", "0–1, satin shine."],
      ["grain", "number", "0.5", "0–1, film grain."],
      ["lightAngle", "number", "120", "Light direction in degrees."],
      ["followMouse", "boolean", "true", "Ripple away from the cursor."],
      ["quality", "number", "0.5", "Render resolution (0.3–1)."],
      ["tier", '"high" | "low"', "auto", "Force the full or light version."],
      ["className", "string", "", ""],
    ],
  },
  {
    id: "holo-card",
    name: "HoloCard",
    group: "Effects",
    path: "animbits/holo-card",
    summary:
      "A card with a holographic foil that shifts as it tilts toward the cursor, or with the phone. Use it for tickets, member passes and team badges. Parts marked with data-depth shift with the tilt so they look raised, and it sways gently when nobody is touching it.",
    example: `import { HoloCard } from "animbits/holo-card";

<HoloCard foil="gold" pattern="lines" style={{ width: 260, height: 380 }}>
  <img src="/badge.webp" alt="" />
  <h3 data-depth="18">Rahim Uddin</h3>
</HoloCard>`,
    notes: [
      "The foil is CSS only, so it costs almost nothing. iPhones ask for motion permission on the first tap before tilting with the phone.",
      "Reduced motion shows the card at a fixed angle with the foil still visible.",
    ],
    props: [
      ["children", "ReactNode", "", "Card content."],
      ["foil", '"rainbow" | "gold" | "silver" | gradient', '"rainbow"', "Foil colors."],
      ["pattern", '"lines" | "dots" | "waves" | "none" | url', '"lines"', "Texture the foil shows through."],
      ["intensity", "number", "0.7", "0–1, foil strength."],
      ["glare", "number", "0.6", "0–1, light spot strength."],
      ["maxTilt", "number", "14", "Degrees."],
      ["radius", "number", "18", "Corner radius in px."],
      ["idle", "boolean", "true", "Sway when untouched."],
      ["gyro", "boolean", "true", "Tilt with the phone."],
      ["className / style", "", "", "Size the card here."],
    ],
  },
  {
    id: "ring-gallery",
    name: "RingGallery",
    group: "Images",
    path: "animbits/ring-gallery",
    summary:
      "Pictures on a 3D ring. Drag or swipe to spin it: it keeps turning after a throw and settles on a card. Click a card to bring it to the front, or use the arrow keys. It turns slowly on its own until someone touches it.",
    example: `import { RingGallery } from "animbits/ring-gallery";

<RingGallery
  cardWidth={220}
  items={[
    { src: "/work/nodi.webp", alt: "A furnished living room", caption: "Nodi Coffee" },
    { src: "/work/padma.webp", alt: "Riverfront pavilion", caption: "The Glass Pavilion" },
    // …6 or more works best
  ]}
  onSelect={(i) => console.log(i)}
/>`,
    notes: [
      "Vertical swipes still scroll the page on phones. The wheel only turns the ring if you pass wheel.",
      "Every card is a button with its alt text; the caption of the front card is announced.",
    ],
    props: [
      ["items", "{ src, alt, caption? }[]", "", "The pictures."],
      ["cardWidth", "number", "240", "Card width in px."],
      ["aspect", "string", '"3 / 4"', "Card aspect ratio."],
      ["gap", "number", "28", "Space between cards in px."],
      ["radius", "number", "14", "Corner radius in px."],
      ["autoRotate", "number", "40", "Seconds per turn when idle; 0 = off."],
      ["tilt", "number", "8", "Degrees the ring leans toward the viewer."],
      ["wheel", "boolean", "false", "Turn with the mouse wheel over it."],
      ["onSelect", "(index) => void", "", "A card came to the front."],
      ["label", "string", '"Gallery"', "Accessible name."],
    ],
  },
  {
    id: "physics-tags",
    name: "PhysicsTags",
    group: "Effects",
    path: "animbits/physics-tags",
    summary:
      "Tags, skills or services that drop into a box with real physics, tumble and pile up. Pick one up and throw it with the mouse or a finger. It's a real list, so screen readers and keyboards reach every tag, and links still open with a tap.",
    example: `import { PhysicsTags } from "animbits/physics-tags";

<PhysicsTags
  height={360}
  tags={["Branding", "Packaging", { label: "ওয়েবসাইট", color: "#ff8fa3" }, { label: "Shop", href: "/shop" }]}
/>`,
    notes: [
      "No physics library: each tag is a rigid pill, solved in a few lines and stopped as soon as everything is at rest.",
      "Reduced motion lays the tags out in rows at the bottom of the box.",
    ],
    props: [
      ["tags", "(string | { label, href?, color?, textColor? })[]", "", "The tags."],
      ["height", "number | string", "360", "Height of the box."],
      ["tagClassName", "string", "", "Class for every tag (font, padding)."],
      ["color / textColor", "string", '"#f2b705" / "#111111"', "Default tag colors."],
      ["gravity", "number", "2400", "px/s²."],
      ["bounce", "number", "0.25", "0–1."],
      ["trigger", '"inView" | "mount"', '"inView"', "When the tags drop."],
      ["label", "string", '"Tags"', "Accessible name of the list."],
    ],
  },
  {
    id: "dot-globe",
    name: "DotGlobe",
    group: "Data",
    path: "animbits/dot-globe",
    summary:
      "A dotted globe of the world's land with pins for offices or customers and glowing arcs for routes. Drag to turn it; it keeps turning slowly on its own. Pass focus to turn it to a city, for example when someone hovers a list of offices. Drawn on a 2D canvas, so it works without WebGL.",
    example: `import { DotGlobe } from "animbits/dot-globe";

const dhaka: [number, number] = [23.81, 90.41];

<DotGlobe
  center={dhaka}
  focus={hovered}            // [lat, lng] or null
  markers={[{ lat: 23.81, lng: 90.41, label: "Dhaka" }, { lat: 51.5, lng: -0.12, label: "London" }]}
  arcs={[{ from: dhaka, to: [51.5, -0.12] }]}
/>`,
    notes: [
      "The land map is built in: a 1° grid made from NOAA's public-domain GLOBE data, about 11 KB.",
      "Arrow keys turn the globe when it has focus. The pin labels are a list, so screen readers read them.",
    ],
    props: [
      ["markers", "{ lat, lng, label?, color? }[]", "[]", "Pins."],
      ["arcs", "{ from, to, color? }[]", "[]", "Routes between [lat, lng] points."],
      ["center", "[lat, lng]", "[23.8, 90.4]", "Point facing you at the start."],
      ["focus", "[lat, lng] | null", "null", "Turn to face this point."],
      ["autoRotate", "number", "50", "Seconds per turn when idle; 0 = off."],
      ["density", "number", "12000", "Points tried on the sphere (about a third are land)."],
      ["dotSize", "number", "1.6", "Land dot size in px."],
      ["dotColor / markerColor / arcColor", "string", '"#a3a3a3" / "#f2b705" / "#f2b705"', ""],
      ["glow", "string", '"rgba(242,183,5,.18)"', "Halo color, or \"transparent\"."],
      ["showBack", "boolean", "true", "Faint far side."],
      ["draggable", "boolean", "true", ""],
      ["labelClassName", "string", "", "Class for pin labels."],
      ["label", "string", '"Globe"', "Accessible name."],
    ],
  },
  {
    id: "property-map",
    name: "PropertyMap",
    group: "Data",
    path: "animbits/property-map",
    summary:
      "An interactive map for real-estate sites: plots colored by status (available, booked, sold) that you can filter and click, price pins, and a detail card that flies the map to the chosen plot. Works with any picture, such as a site plan, a master plan or a drawn map of the area, and needs no map library.",
    example: `import { PropertyMap } from "animbits/property-map";

<PropertyMap
  src="/plan.svg" alt="Site plan of Shapla Garden City" width={1600} height={1000}
  plots={[
    { id: "A-1", label: "Plot A-1", status: "available", area: "3 katha", price: 9600000,
      points: [[63, 115], [143, 115], [143, 277], [63, 277]], href: "/plots/a-1" },
  ]}
  pins={[{ id: "office", x: 25, y: 430, label: "Sales office", image: "/office.webp" }]}
  statusLabels={{ available: "খালি", booked: "বুকড", sold: "বিক্রি হয়েছে" }}
/>`,
    notes: [
      "Coordinates are the map picture's own pixels, so you can trace plots in any drawing app.",
      "Mouse: drag to move, ⌘/Ctrl + scroll or double-click to zoom. Phones: one finger scrolls the page, two fingers move and pinch the map.",
      "Every plot and pin is a button with its status, size and price in its name; Escape closes the card.",
    ],
    props: [
      ["src / alt", "string", "", "The map picture."],
      ["width / height", "number", "", "Size of the picture in its own pixels."],
      ["plots", "{ id, points, status, label, price?, area?, image?, details?, href? }[]", "[]", ""],
      ["pins", "{ id, x, y, label, price?, image?, details?, href?, color? }[]", "[]", ""],
      ["viewHeight", "number | string", "560", "Height on the page."],
      ["statusColors / statusLabels", "Record<status, string>", "green / amber / red", ""],
      ["legend", "boolean", "true", "Status buttons that also filter."],
      ["locale / currency", "string", '"en-IN" / "BDT"', "Number price format (lakh grouping)."],
      ["formatPrice", "(n) => string", "", "Your own price format."],
      ["linkLabel", "string", '"View details"', ""],
      ["maxZoom", "number", "4", ""],
      ["onSelect", "(item | null) => void", "", ""],
      ["renderCard", "(item, close) => ReactNode", "", "Replace the detail card."],
    ],
  },
  {
    id: "menu-overlay",
    name: "MenuOverlay",
    group: "Page flow",
    path: "animbits/menu-overlay",
    summary:
      "A full-screen menu that opens from its button: a circle grows out of the button, or panels drop in, then big links rise one after another. Hovering a link shows its picture beside the list. Focus stays inside while it's open, Escape closes it, and the page behind doesn't scroll.",
    example: `import { MenuOverlay } from "animbits/menu-overlay";

<MenuOverlay
  shape="circle"
  color="#f2b705" textColor="#111"
  items={[
    { label: "Work", href: "/work", image: "/menu/work.webp", meta: "06" },
    { label: "যোগাযোগ", href: "/contact", image: "/menu/contact.webp" },
  ]}
  footer={<a href="mailto:hello@oxbow.studio">hello@oxbow.studio</a>}
/>`,
    notes: [
      "Place it where your header's menu button goes; the button inside the menu sits exactly over it, so the icon turns into a cross in place.",
      "With Next.js, pass onNavigate={(item) => { router.push(item.href) }} to use the router.",
    ],
    props: [
      ["items", "{ label, href, image?, meta? }[]", "", "Menu links."],
      ["footer", "ReactNode", "", "Contact details, social links."],
      ["shape", '"circle" | "panels"', '"circle"', "How it opens."],
      ["color / textColor", "string", '"#111111" / "#f5f5f5"', ""],
      ["openLabel / closeLabel", "string", '"Menu" / "Close"', "Button text."],
      ["buttonClassName / buttonStyle", "", "", "Style the button."],
      ["linkClassName", "string", "", "Font for the links."],
      ["onNavigate", "(item) => void | boolean", "", "Navigate yourself; return false to keep the plain link."],
      ["label", "string", '"Site menu"', "Accessible name."],
      ["zIndex", "number", "1000", ""],
    ],
  },
  {
    id: "split-reveal",
    name: "SplitReveal",
    group: "Text",
    path: "animbits/split-reveal",
    summary:
      "A heading or paragraph that rises into view line by line, word by word, or letter by letter from behind a mask. The line split is measured in the browser, so it follows the real wrapping at every width. Letters split by grapheme, so Bangla conjuncts and vowel signs stay whole.",
    example: `import { SplitReveal } from "animbits/split-reveal";

<SplitReveal as="h2" by="line">
  We design brands and websites for people who make real things.
</SplitReveal>

<SplitReveal as="p" by="word" delay={300}>
  ঢাকার একটি ছোট স্টুডিও
</SplitReveal>`,
    notes: ["Screen readers read the sentence once, not piece by piece. Reduced motion fades it in instead."],
    props: [
      ["children", "string", "", "The text."],
      ["as", "element", '"div"', "h1, h2, p…"],
      ["by", '"line" | "word" | "char"', '"line"', "What rises together."],
      ["stagger", "number", "110 / 40 / 18", "ms between pieces."],
      ["duration", "number", "900", "ms per piece."],
      ["delay", "number", "0", "ms before starting."],
      ["trigger", '"inView" | "mount"', '"inView"', ""],
      ["threshold", "number", "0.3", "How much must be visible."],
      ["repeat", "boolean", "false", "Play each time it comes back into view."],
      ["rotate", "number", "0", "Degrees each piece turns as it rises."],
    ],
  },
  {
    id: "text-roll",
    name: "TextRoll",
    group: "Text",
    path: "animbits/text-roll",
    summary:
      "Links and buttons whose letters roll up one after another on hover, swapping in a fresh copy. It's CSS only after render, so a whole navigation of them costs nothing. Bangla conjuncts roll as one letter.",
    example: `import { TextRoll } from "animbits/text-roll";

<TextRoll as="a" href="/work">Selected work</TextRoll>

// inside a bigger button: roll when the button is hovered
<a href="/contact" className="btn">
  <TextRoll hoverOn="parent">যোগাযোগ</TextRoll>
</a>`,
    props: [
      ["children", "string", "", "The text."],
      ["as", "element", '"span"', "a, button…; other props pass through."],
      ["stagger", "number", "25", "ms between letters."],
      ["duration", "number", "450", "ms per letter."],
      ["direction", '"up" | "down"', '"up"', ""],
      ["hoverOn", '"self" | "parent"', '"self"', "What hover starts it."],
      ["hoverColor", "string", "", "Color of the copy that rolls in."],
    ],
  },
  {
    id: "text-scramble",
    name: "TextScramble",
    group: "Text",
    path: "animbits/text-scramble",
    summary:
      "Text that decodes from flickering random characters into the real words, one letter at a time. Bangla flickers through Bangla letters and digits through digits of the same script. Change the text and it scrambles from the old words to the new ones, which suits status labels and buttons.",
    example: `import { TextScramble } from "animbits/text-scramble";

<TextScramble as="h2" text="Brand, web and motion" />
<TextScramble text="১,৪৫০ টাকা" trigger="hover" />

// status label: scrambles each time the text changes
<TextScramble text={status} trigger="change" duration={600} />`,
    notes: ["Screen readers only hear the real text. With reduced motion the text just changes."],
    props: [
      ["text", "string", "", "The words to land on."],
      ["as", "element", '"span"', ""],
      ["trigger", '"inView" | "hover" | "mount" | "change"', '"inView"', ""],
      ["duration", "number", "900", "ms."],
      ["chars", '"auto" | "latin" | "bangla" | "digits" | "symbols" | string', '"auto"', "Characters to flicker through."],
      ["scrambleClassName", "string", "", "Class for letters still flickering."],
      ["repeat", "boolean", "false", "Play each time it comes into view."],
    ],
  },
  {
    id: "horizontal-scroll",
    name: "HorizontalScroll",
    group: "Scroll",
    path: "animbits/horizontal-scroll",
    summary:
      "A pinned section where scrolling down moves a row of panels sideways, for a process, a timeline or a gallery. One pixel down is one pixel sideways, so it never feels hijacked, and tabbing to a panel scrolls it into view. On phones it turns into a native swipe row with snap points.",
    example: `import { HorizontalScroll } from "animbits/horizontal-scroll";

<HorizontalScroll gap="28px" progressColor="#f2b705" label="Our process">
  {steps.map((s) => (
    <article key={s.title} style={{ width: "min(440px, 78vw)" }}>…</article>
  ))}
</HorizontalScroll>`,
    notes: ["Give each panel a width. The section's height is set for you from the row's length."],
    props: [
      ["children", "ReactNode", "", "The panels."],
      ["gap", "string", '"24px"', "Space between panels."],
      ["smooth", "number", "0.12", "0–1, easing after the scroll; 0 = locked."],
      ["progress / progressColor", "boolean / string", "true / currentColor", "Progress line."],
      ["mobile", '"swipe" | "scroll"', '"swipe"', "Behavior on narrow screens."],
      ["breakpoint", "number", "760", "px."],
      ["onProgress", "(p) => void", "", "0–1."],
      ["trackClassName", "string", "", "Class for the row."],
      ["label", "string", '"Scroll sideways"', "Accessible name."],
    ],
  },
  {
    id: "scroll-zoom",
    name: "ScrollZoom",
    group: "Scroll",
    path: "animbits/scroll-zoom",
    summary:
      "A picture or video that starts small in a framed card and grows to fill the screen as you scroll. Two words can sit beside the frame and part around it, and content such as a heading and button fades in over the full-screen picture at the end.",
    example: `import { ScrollZoom } from "animbits/scroll-zoom";

<ScrollZoom
  src="/video/padma-walk.mp4" poster="/video/padma-walk.webp"
  alt="Walking along the riverfront at dusk"
  words={["Padma", "Riverfront"]}
>
  <h2>A promenade for 40,000 people</h2>
</ScrollZoom>`,
    notes: ["Videos play only while on screen. Reduced motion shows the full-screen picture straight away."],
    props: [
      ["src / alt", "string", "", "Picture or .mp4/.webm."],
      ["poster", "string", "", "Video poster."],
      ["from", "[width, height]", "[0.36, 0.42]", "Start size as a share of the screen."],
      ["radius", "number", "18", "Start corner radius, px."],
      ["length", "number", "1.6", "Scroll length in screen heights."],
      ["words", "[string, string]", "", "Words that part around the frame."],
      ["wordsClassName", "string", "", "Font for the words."],
      ["children", "ReactNode", "", "Appears over the picture at the end."],
      ["background", "string", '"transparent"', "Around the frame."],
    ],
  },
  {
    id: "curtain-footer",
    name: "CurtainFooter",
    group: "Scroll",
    path: "animbits/curtain-footer",
    summary:
      "A footer that waits underneath the page: as you reach the end, the page lifts away like a curtain and uncovers it, its content drifting into place out of the shade. Pure CSS sticky positioning does the reveal; a little script adds the drift.",
    example: `import { CurtainFooter } from "animbits/curtain-footer";

// last child of your page; the sections above need a background color
<main>…</main>
<CurtainFooter background="#f2b705">
  <h2>Let's make something real.</h2>
</CurtainFooter>`,
    notes: [
      "Put it last, next to your sections, and give the sections a background so they cover it. Don't give an element wrapping both a background color.",
      "A footer taller than the screen simply scrolls in as normal.",
    ],
    props: [
      ["children", "ReactNode", "", "Footer content."],
      ["background", "string", '"#111111"', ""],
      ["parallax", "number", "0.3", "How far the content trails (0–0.5)."],
      ["shade", "number", "0.6", "Darkness while mostly covered, 0–1."],
      ["className / style", "", "", ""],
    ],
  },
  {
    id: "image-trail",
    name: "ImageTrail",
    group: "Effects",
    path: "animbits/image-trail",
    summary:
      "Pictures that appear one after another along the cursor's path and fade away behind it, the studio-hero favourite. It reuses a small pool of images, so it stays light however long you play. On touch screens it draws its own slow loop while in view.",
    example: `import { ImageTrail } from "animbits/image-trail";

<ImageTrail images={["/work/a.webp", "/work/b.webp", "/work/c.webp"]} style={{ minHeight: "100vh" }}>
  <h1>Oxbow studio</h1>
</ImageTrail>`,
    notes: ["Decorative: the pictures are hidden from screen readers, and nothing appears with reduced motion."],
    props: [
      ["images", "string[]", "", "Shown in turn."],
      ["children", "ReactNode", "", "Content on top."],
      ["size / aspect", "number / string", '220 / "4 / 5"', "Picture size."],
      ["spacing", "number", "90", "px of movement per picture."],
      ["life", "number", "1000", "ms each picture stays."],
      ["variant", '"fade" | "drop" | "depth"', '"fade"', "How pictures leave."],
      ["rotate", "number", "8", "Max random turn, degrees."],
      ["radius", "number", "8", ""],
      ["autoplayOnTouch", "boolean", "true", "Draw a loop on touch screens."],
    ],
  },
  {
    id: "drag-canvas",
    name: "DragCanvas",
    group: "Images",
    path: "animbits/drag-canvas",
    summary:
      "An endless grid of pictures you drag in any direction, with momentum. It wraps around, so it never runs out, and shrinks a little while you drag. Click a tile without dragging to open it; tabbing to a tile glides it to the middle.",
    example: `import { DragCanvas } from "animbits/drag-canvas";

<DragCanvas
  style={{ height: "100vh" }}
  items={projects.map((p) => ({ src: p.cover, alt: p.title, title: p.title, href: \`/work/\${p.slug}\` }))}
/>`,
    notes: ["It takes over touch dragging inside its area, so give it a clear frame on phones (or a fixed height that leaves page above and below)."],
    props: [
      ["items", "{ src, alt, title?, href? }[]", "", "Repeated to fill the grid."],
      ["tileWidth", "number", "260", "px."],
      ["aspect", "string", '"4 / 5"', ""],
      ["gap", "number", "28", "px."],
      ["stagger", "boolean", "true", "Offset every other column."],
      ["zoomOnDrag", "boolean", "true", ""],
      ["wheel", "boolean", "false", "Move with the wheel over it."],
      ["onSelect", "(item, index) => void | boolean", "", "Return false to follow the link."],
      ["label", "string", '"Project grid"', ""],
    ],
  },
  {
    id: "liquid-image",
    name: "LiquidImage",
    group: "Images",
    path: "animbits/liquid-image",
    summary:
      "A picture that ripples like liquid under the cursor, with a red and blue split when the cursor moves fast, and optionally while the page scrolls. The real <img> stays underneath for screen readers and browsers without WebGL, and the GPU only runs while something is moving.",
    example: `import { LiquidImage } from "animbits/liquid-image";

<LiquidImage src="/work/jamdani.webp" alt="A dark kitchen with a long island" style={{ aspectRatio: "4 / 3" }} />`,
    notes: ["Pictures from another domain need CORS headers; without them it keeps the plain picture."],
    props: [
      ["src / alt", "string", "", ""],
      ["strength", "number", "0.8", "0–1."],
      ["radius", "number", "0.35", "Ripple size, share of width."],
      ["rgbSplit", "number", "0.6", "0–1."],
      ["onScroll", "boolean", "false", "Ripple while scrolling fast."],
      ["rounded", "number", "0", "Corner radius, px."],
    ],
  },
  {
    id: "product-loupe",
    name: "ProductLoupe",
    group: "Commerce",
    path: "animbits/product-loupe",
    summary:
      "A magnifier for product photos: a round lens follows the cursor, or the whole photo zooms and follows it. On phones, tap to zoom in, drag to look around and tap again to zoom out. The big image loads only the first time someone zooms.",
    example: `import { ProductLoupe } from "animbits/product-loupe";

<ProductLoupe src="/mug-800.webp" zoomSrc="/mug-2400.webp" alt="Field Mug in turmeric glaze" zoom={2.5} />`,
    notes: ["Keyboard: Enter zooms, arrow keys move around, Escape zooms out. Give the frame the photo's aspect ratio."],
    props: [
      ["src / alt", "string", "", "The photo."],
      ["zoomSrc", "string", "src", "Larger version for the close-up."],
      ["zoom", "number", "2.5", ""],
      ["mode", '"lens" | "inner"', '"lens"', ""],
      ["lensSize", "number", "200", "px."],
      ["radius", "number", "12", ""],
    ],
  },
  {
    id: "flashlight-reveal",
    name: "FlashlightReveal",
    group: "Effects",
    path: "animbits/flashlight-reveal",
    summary:
      "A dark surface with a soft light around the cursor that uncovers a hidden layer underneath: a photo, a message or a second design. The light grows when you move fast and drifts on its own when nobody is pointing; on phones it follows your finger.",
    example: `import { FlashlightReveal } from "animbits/flashlight-reveal";

<FlashlightReveal
  reveal={<img src="/night.webp" alt="" />}
  revealLabel="Underneath: the pavilion lit at dusk."
>
  <div className="dark-panel">Lights out</div>
</FlashlightReveal>`,
    props: [
      ["children", "ReactNode", "", "The surface everyone sees."],
      ["reveal", "ReactNode", "", "The hidden layer."],
      ["revealLabel", "string", "", "What screen readers hear for the hidden layer."],
      ["size", "number", "180", "Light radius, px."],
      ["softness", "number", "0.45", "Soft edge, 0–1."],
      ["grow", "boolean", "true", "Bigger when moving fast."],
      ["wander", "boolean", "true", "Drift when idle."],
    ],
  },
  {
    id: "sound-toggle",
    name: "SoundToggle",
    group: "Page flow",
    path: "animbits/sound-toggle",
    summary:
      "A sound on/off button with animated equaliser bars for background audio. It always starts silent, fades in and out, pauses in background tabs, and can remember the visitor's choice: if they left sound on, it returns at their first click or key press.",
    example: `import { SoundToggle } from "animbits/sound-toggle";

<SoundToggle src="/audio/ambient.m4a" volume={0.4} onLabel="Sound on" offLabel="Sound off" />`,
    props: [
      ["src", "string", "", "Looping audio file."],
      ["volume", "number", "0.5", "0–1."],
      ["fade", "number", "600", "ms."],
      ["remember / storageKey", "boolean / string", 'true / "animbits-sound"', "Keep the choice on this device."],
      ["bars", "number", "4", ""],
      ["onLabel / offLabel", "string", '"Sound on" / "Sound off"', "Empty for bars only."],
      ["label", "string", '"Background sound"', "Accessible name."],
      ["color", "string", "currentColor", "Bar color."],
      ["onChange", "(on) => void", "", ""],
    ],
  },
  {
    id: "reveal",
    name: "Reveal",
    group: "Scroll",
    path: "animbits/reveal",
    summary:
      "Elements that fade and slide into place as they scroll into view: the animation every site uses, done properly. Pass stagger to bring a grid of cards or a list in one after another. Without JavaScript everything simply shows, and reduced motion fades without moving.",
    example: `import { Reveal } from "animbits/reveal";

<Reveal as="h2">Selected work</Reveal>

<Reveal stagger={110} className="grid">
  {projects.map((p) => <Card key={p.slug} {...p} />)}
</Reveal>`,
    props: [
      ["children", "ReactNode", "", ""],
      ["as", "element", '"div"', ""],
      ["effect", '"fade-up" | "fade" | "scale" | "slide-left" | "slide-right" | "blur"', '"fade-up"', ""],
      ["stagger", "number", "0", "ms between direct children; 0 = all at once."],
      ["duration / delay", "number", "900 / 0", "ms."],
      ["distance", "number", "40", "px for slides."],
      ["threshold", "number", "0.15", ""],
      ["repeat", "boolean", "false", ""],
    ],
  },
  {
    id: "parallax-image",
    name: "ParallaxImage",
    group: "Images",
    path: "animbits/parallax-image",
    summary:
      "A picture that moves a little slower than its frame as you scroll, for a sense of depth. The picture is made just tall enough that no edge ever shows, and it only works while on screen.",
    example: `import { ParallaxImage } from "animbits/parallax-image";

<ParallaxImage src="/work/padma.webp" alt="The Glass Pavilion from the garden" style={{ aspectRatio: "21 / 9" }} speed={0.2} />`,
    props: [
      ["src / alt", "string", "", ""],
      ["speed", "number", "0.15", "Drift as a share of the frame height (−0.4 to 0.4)."],
      ["zoom", "boolean", "false", "Zoom out slightly while crossing the screen."],
      ["radius", "number", "0", "px."],
      ["srcSet / sizes / loading", "", "", "Passed to the <img>."],
      ["className / style", "", "", "Size the frame here."],
    ],
  },
  {
    id: "magnetic-button",
    name: "MagneticButton",
    group: "Forms",
    path: "animbits/magnetic-button",
    summary:
      "A button, link or icon that's pulled toward the cursor when it comes close and springs back when it leaves, with the label moving a little further for depth. Mouse only: nothing moves on touch screens or with reduced motion.",
    example: `import { MagneticButton } from "animbits/magnetic-button";

<MagneticButton className="btn">Start a project</MagneticButton>
<MagneticButton as="a" href="/contact" strength={0.5}>যোগাযোগ</MagneticButton>`,
    props: [
      ["children", "ReactNode", "", ""],
      ["as", "element", '"button"', "Other props pass through."],
      ["strength", "number", "0.35", "0–1, how far it follows."],
      ["innerStrength", "number", "0.15", "Extra movement of the label."],
      ["area", "number", "40", "px around it where the pull starts."],
    ],
  },
  {
    id: "accordion",
    name: "Accordion",
    group: "Forms",
    path: "animbits/accordion",
    summary:
      "A question-and-answer list whose answers open with a smooth height change and a turning icon. Built on native <details>, so it works without JavaScript, the browser's find-in-page opens the right answer, and keyboards and screen readers get the standard behavior.",
    example: `import { Accordion } from "animbits/accordion";

<Accordion
  single
  defaultOpen={[0]}
  items={[
    { title: "How long does a website take?", content: <p>Six to ten weeks.</p> },
    { title: "কত খরচ হবে?", content: <p>১,৫০,০০০ টাকা থেকে শুরু।</p> },
  ]}
/>`,
    props: [
      ["items", "{ title, content }[]", "", ""],
      ["single", "boolean", "false", "Only one open at a time."],
      ["defaultOpen", "number[]", "[]", ""],
      ["duration", "number", "450", "ms."],
      ["icon", '"plus" | "chevron" | "none"', '"plus"', ""],
      ["titleClassName / contentClassName", "string", "", ""],
      ["lineColor", "string", '"rgba(127,127,127,.3)"', ""],
    ],
  },
  {
    id: "lightbox",
    name: "Lightbox",
    group: "Images",
    path: "animbits/lightbox",
    summary:
      "A thumbnail grid whose pictures grow into a full-screen view from exactly where they sit. Swipe or use the arrows to move between pictures, swipe down or press Escape to close (it shrinks back into its thumbnail), and double-tap, double-click or pinch to zoom.",
    example: `import { Lightbox } from "animbits/lightbox";

<Lightbox
  images={[
    { src: "/work/nodi-2400.webp", thumb: "/work/nodi-600.webp", alt: "A furnished living room", caption: "Nodi Coffee" },
    { src: "/work/padma-2400.webp", thumb: "/work/padma-600.webp", alt: "Riverfront pavilion" },
  ]}
/>`,
    notes: ["Focus stays inside while open and returns to the thumbnail. Neighbouring pictures are loaded ahead."],
    props: [
      ["images", "{ src, thumb?, alt, caption? }[]", "", ""],
      ["className / style", "", "", "The thumbnail grid (a responsive grid by default)."],
      ["thumbClassName / thumbAspect", "string", '"" / "4 / 3"', ""],
      ["backdrop", "string", '"rgba(8,8,8,.94)"', ""],
      ["zoom", "number", "2.5", "Double-click zoom."],
      ["labels", "{ close, next, prev, of }", "", "e.g. Bangla."],
      ["zIndex", "number", "1000", ""],
    ],
  },
  {
    id: "morph-tabs",
    name: "MorphTabs",
    group: "Forms",
    path: "animbits/morph-tabs",
    summary:
      "Tabs with a pill or underline that slides to the chosen tab, content that slides in from the direction you moved, and a box that resizes smoothly to the new content. Full keyboard support with arrow keys, Home and End.",
    example: `import { MorphTabs } from "animbits/morph-tabs";

<MorphTabs
  indicatorColor="#f2b705" activeTextColor="#111"
  tabs={[
    { label: "Branding", content: <Pricing plan="brand" /> },
    { label: "Websites", content: <Pricing plan="web" /> },
  ]}
/>`,
    props: [
      ["tabs", "{ label, content }[]", "", ""],
      ["defaultIndex / index / onChange", "", "0", "Uncontrolled or controlled."],
      ["variant", '"pill" | "underline"', '"pill"', ""],
      ["indicatorColor / activeTextColor", "string", 'currentColor / "#fff"', ""],
      ["animateHeight", "boolean", "true", ""],
      ["listClassName / tabClassName", "string", "", ""],
      ["label", "string", '"Tabs"', "Accessible name."],
    ],
  },
  {
    id: "theme-toggle",
    name: "ThemeToggle",
    group: "Page flow",
    path: "animbits/theme-toggle",
    summary:
      "A light/dark switch where the new theme spreads across the page in a circle from the button, while the sun turns into a moon. It starts from the saved choice or the system setting, follows the system until the visitor chooses, and remembers the choice.",
    example: `import { ThemeToggle } from "animbits/theme-toggle";
import { themeInitScript } from "animbits/utils";

// app/layout.tsx: set the theme before paint, so there's no flash
<head><script dangerouslySetInnerHTML={{ __html: themeInitScript() }} /></head>

<ThemeToggle />   // sets <html data-theme="dark|light">

/* CSS */
html[data-theme="dark"] { --bg: #0b0b0b; --fg: #f2f2f2; }`,
    notes: ["Uses the browser's View Transitions; without them (or with reduced motion) the theme switches instantly."],
    props: [
      ["attribute", "string", '"data-theme"', 'Or "class" for a .dark class.'],
      ["storageKey", "string", '"animbits-theme"', ""],
      ["transition", '"circle" | "fade" | "none"', '"circle"', ""],
      ["duration", "number", "650", "ms."],
      ["size", "number", "22", "Icon size, px."],
      ["labels", "{ toDark, toLight }", "", "Accessible names."],
      ["onChange", "(theme) => void", "", ""],
    ],
  },
  {
    id: "toaster",
    name: "Toaster",
    group: "Page flow",
    path: "animbits/toaster",
    summary:
      "Notifications that stack with the newest in front and older ones tucked behind. Hover or focus the stack to spread it out, swipe a toast sideways to dismiss it, and update a loading toast into a success in place. Timers pause on hover and in background tabs.",
    example: `import { Toaster, toast } from "animbits/toaster";

// once, in your layout
<Toaster position="bottom-right" />

// anywhere in client code
toast.success("Order placed", { description: "We'll text you when it ships." });
const id = toast.loading("Uploading…");  toast.success("Uploaded", { id });
toast("Photo deleted", { action: { label: "Undo", onClick: restore } });`,
    notes: ["Errors are announced right away to screen readers; everything else politely."],
    props: [
      ["position", '"bottom-right" | "bottom-left" | "bottom-center" | "top-…"', '"bottom-right"', ""],
      ["duration", "number", "4000", "ms; errors stay twice as long."],
      ["visible", "number", "3", "Toasts in the collapsed stack."],
      ["width", "number", "360", "px."],
      ["theme", '"dark" | "light"', '"dark"', ""],
      ["toast(message, { type, description, duration, action, id })", "", "", "Also toast.success / error / info / loading / dismiss."],
    ],
  },
  {
    id: "countdown",
    name: "Countdown",
    group: "Commerce",
    path: "animbits/countdown",
    summary:
      "A countdown with split-flap digits for sales, launches and events. Bangla digits and labels are one prop away, it can drop the days and count in hours, and it swaps to your own message when time is up. Screen readers hear the time left once a minute, not every second.",
    example: `import { Countdown } from "animbits/countdown";

<Countdown to="2026-11-11T00:00:00+06:00" completed={<a href="/sale">The sale is on</a>} />

<Countdown
  to={offerEnds} units={["hours", "minutes", "seconds"]} digits="bn"
  labels={{ hours: "ঘণ্টা", minutes: "মিনিট", seconds: "সেকেন্ড" }}
/>`,
    props: [
      ["to", "Date | number | string", "", "End time; include the time zone in strings."],
      ["units", '("days" | "hours" | "minutes" | "seconds")[]', "all four", ""],
      ["labels", "Record<unit, string>", "", ""],
      ["digits", '"en" | "bn"', '"en"', ""],
      ["completed", "ReactNode", "", "Shown when time is up."],
      ["onComplete", "() => void", "", ""],
      ["cardColor / textColor", "string", '"#1c1c1c" / "#f5f5f5"', ""],
      ["digitClassName", "string", "", "Font and size of digits."],
    ],
  },
  {
    id: "flip-book",
    name: "FlipBook",
    group: "Commerce",
    path: "animbits/flip-book",
    summary:
      "A catalogue, menu or brochure with real page turns: drag a page from its edge, click either side, or use the arrow keys. Two-page spreads on wide screens and one page at a time on phones. Pages are any elements, such as pictures, text or prices.",
    example: `import { FlipBook } from "animbits/flip-book";

<FlipBook pageRatio={0.72} label="Café menu">
  <Cover />
  <img src="/menu/coffee.webp" alt="" />
  <CoffeePrices />
  …
</FlipBook>`,
    notes: ["Pages that aren't showing are kept out of the tab order. Reduced motion turns pages instantly."],
    props: [
      ["children", "ReactNode", "", "The pages; the first is the cover."],
      ["pageRatio", "number", "0.72", "Width ÷ height of one page."],
      ["mode", '"auto" | "spread" | "single"', '"auto"', ""],
      ["breakpoint", "number", "720", "px for auto."],
      ["duration", "number", "800", "ms per turn."],
      ["paper", "string", '"#f4f1ea"', "Back of pages in single mode."],
      ["labels", "{ next, prev, page, of }", "", ""],
      ["onPageChange", "(page) => void", "", ""],
    ],
  },
  {
    id: "testimonial-slider",
    name: "TestimonialSlider",
    group: "Images",
    path: "animbits/testimonial-slider",
    summary:
      "Client quotes one at a time: the words of each quote rise in, and a bar shows how long until the next. Swipe, drag or use the arrows to move. Autoplay pauses on hover, on focus, off-screen and in background tabs, and there's a pause button, as accessibility rules ask for anything that moves by itself.",
    example: `import { TestimonialSlider } from "animbits/testimonial-slider";

<TestimonialSlider
  accent="#f2b705"
  items={[
    { quote: "Online orders tripled before Eid.", name: "Farzana Akter", role: "Founder, Nodi Coffee", avatar: "/people/farzana.webp" },
  ]}
/>`,
    props: [
      ["items", "{ quote, name, role?, avatar?, extra? }[]", "", ""],
      ["interval", "number", "6000", "ms; 0 = no autoplay."],
      ["accent", "string", "currentColor", "Progress bars."],
      ["quoteClassName", "string", "", ""],
      ["labels", "{ next, prev, pause, play, of }", "", ""],
      ["label", "string", '"What clients say"', ""],
    ],
  },
  {
    id: "step-form",
    name: "StepForm",
    group: "Forms",
    path: "animbits/step-form",
    summary:
      "A form split into steps, for bookings, enquiries and sign-ups. A bar fills as you go, each step slides in from the side you're heading, and the box resizes smoothly. Each step is checked with the browser's own validation plus your own rule, and all the fields stay in one real form, so the final FormData has everything.",
    example: `import { StepForm } from "animbits/step-form";

<StepForm
  onSubmit={(data) => fetch("/api/enquiry", { method: "POST", body: data })}
  done={<p>Thanks, we'll reply within a day.</p>}
  steps={[
    { title: "Project", content: <Needs />, validate: (d) => d.getAll("need").length ? undefined : "Pick at least one." },
    { title: "About you", content: <><input name="name" required /><input name="email" type="email" required /></> },
    { title: "Details", content: <textarea name="about" required /> },
  ]}
/>`,
    notes: ["Enter moves to the next step. Focus moves to the first field of each step, and errors are announced."],
    props: [
      ["steps", "{ title, content, validate? }[]", "", ""],
      ["onSubmit", "(data: FormData) => void | Promise", "", "Throw to show an error."],
      ["done", "ReactNode", "", "Shown after a successful submit."],
      ["accent", "string", '"#f2b705"', ""],
      ["labels", "{ next, back, submit, step, of }", "", ""],
      ["buttonClassName", "string", "", ""],
    ],
  },
  {
    id: "circular-text",
    name: "CircularText",
    group: "Text",
    path: "animbits/circular-text",
    summary:
      "A round text badge (\"Scroll down · Since 2019 ·\") that turns slowly and spins faster while the page scrolls, winding down smoothly when you stop. The text is spaced to fill the circle exactly, and anything can sit in the middle.",
    example: `import { CircularText } from "animbits/circular-text";

<CircularText text="Scroll down · Scroll down · Scroll down · " size={160}>
  <ArrowDown />
</CircularText>`,
    props: [
      ["text", "string", "", "Repeat it with separators."],
      ["children", "ReactNode", "", "Centre content."],
      ["size", "number", "140", "px."],
      ["speed", "number", "18", "deg/s; negative reverses."],
      ["scrollBoost", "number", "1", "0 = ignore scrolling."],
      ["fontScale", "number", "0.105", "Font size as a share of size."],
      ["textClassName", "string", "", ""],
    ],
  },
  {
    id: "rotating-words",
    name: "RotatingWords",
    group: "Text",
    path: "animbits/rotating-words",
    summary:
      "One word in a headline that keeps changing (\"We build brands / websites / apps\"), sliding up through a mask or flipping over, while the line resizes smoothly to fit each word. It pauses off-screen and in background tabs, and screen readers hear the full list once.",
    example: `import { RotatingWords } from "animbits/rotating-words";

<h1>We build <RotatingWords words={["brands", "websites", "shops"]} /></h1>
<h2>আমরা তৈরি করি <RotatingWords words={["ব্র্যান্ড", "ওয়েবসাইট"]} effect="flip" /></h2>`,
    props: [
      ["words", "string[]", "", ""],
      ["interval", "number", "2200", "ms per word."],
      ["effect", '"slide" | "flip"', '"slide"', ""],
      ["srText", "string", "words joined", "What screen readers hear."],
      ["className / style", "", "", ""],
    ],
  },
  {
    id: "draw-svg",
    name: "DrawSVG",
    group: "Scroll",
    path: "animbits/draw-svg",
    summary:
      "Line drawings, signatures, logos and map routes that draw themselves stroke by stroke, once as they come into view or following the scroll forwards and back. Works on any inline SVG with stroked shapes, and fills fade in at the end.",
    example: `import { DrawSVG } from "animbits/draw-svg";

<DrawSVG duration={2400}>
  <svg viewBox="0 0 400 300">
    <path d="M110 130h170v70…" fill="none" stroke="#f2b705" strokeWidth="3" />
  </svg>
</DrawSVG>

<DrawSVG trigger="scroll"><RouteSvg /></DrawSVG>`,
    notes: ["Longer strokes get more time, so a drawing paces itself naturally. Reduced motion shows the finished drawing."],
    props: [
      ["children", "<svg>", "", "Its stroked shapes are drawn."],
      ["trigger", '"inView" | "scroll"', '"inView"', ""],
      ["duration", "number", "2000", "ms (inView)."],
      ["stagger", "number", "0.6", "0 = all together, 1 = one after another."],
      ["fillAfter", "boolean", "true", "Fade fills in at the end."],
      ["scrollLength", "number", "0.8", "Screens of scrolling to finish (scroll)."],
    ],
  },
  {
    id: "stack-scroll",
    name: "StackScroll",
    group: "Scroll",
    path: "animbits/stack-scroll",
    summary:
      "Cards that pin near the top of the screen and stack on top of each other as you scroll, with the earlier ones shrinking and dimming behind. Plain CSS sticky does the pinning, so it's smooth everywhere; a little script adds the depth.",
    example: `import { StackScroll } from "animbits/stack-scroll";

<StackScroll top={80} peek={16}>
  <ServiceCard title="Branding" />
  <ServiceCard title="Websites" />
  <ServiceCard title="Motion" />
</StackScroll>`,
    notes: ["Give the cards a background color. Their height sets how long each one stays."],
    props: [
      ["children", "ReactNode", "", "The cards."],
      ["top", "number", "80", "px from the top where cards stop."],
      ["peek", "number", "14", "px of each earlier card still showing."],
      ["shrink", "number", "0.05", "Per stacked card."],
      ["dim", "number", "0.35", "0–1."],
      ["gap", "number", "32", "px before stacking."],
    ],
  },
  {
    id: "map-view",
    name: "MapView",
    group: "Maps",
    path: "animbits/map-view",
    summary:
      "An interactive map drawn by MapLibre GL JS on OpenFreeMap's free vector maps: sharp labels at every zoom, real light and dark styles, smooth fly-to, and markers, routes and areas that move with it. MapLibre loads only when the map is about to scroll into view.",
    example: `import { MapView, MapMarker, MapPath } from "animbits/map-view";

<MapView center={[23.78, 90.41]} zoom={13} style={{ height: 480 }}>
  <MapMarker position={[23.7808, 90.4165]}><span className="pin">Gulshan 1</span></MapMarker>
  <MapPath points={route} color="#f2b705" width={4} />
  <MapPath points={zone} closed fillOpacity={0.2} />
</MapView>

// fly from code: const map = useRef<MapApi>(null);  map.current?.flyTo([22.36, 91.82], 12)`,
    notes: [
      "Needs MapLibre: npm i maplibre-gl. It's an optional dependency of animbits, so only sites that use the maps install it. Import maps from their own paths (animbits/map-view and so on), not from \"animbits\".",
      "The map look comes from OpenFreeMap (openfreemap.org): free, no API key, no limit on views, commercial use allowed. It's run on donations with no uptime guarantee, so mapStyle lets you switch to another style (MapTiler, Stadia, your own server) at any time.",
      "MapLibre's worker loads from jsDelivr by default. To host it yourself, copy node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs into /public and pass workerUrl=\"/maplibre-gl-worker.mjs\".",
      "Zoom follows MapLibre: about 11 for a city, 15 for a neighbourhood, 17 for a street.",
      "By default the page keeps scrolling: zoom with Ctrl/⌘ + scroll, and on phones move the map with two fingers. Use gestures=\"greedy\" for full-screen maps.",
      "useMap() inside the map gives project, flyTo, fitBounds, subscribe and the MapLibre map itself (maplibre()), for anything else.",
    ],
    props: [
      ["center", "[lat, lng]", "", ""],
      ["zoom / minZoom / maxZoom", "number", "12 / 1 / 19", ""],
      ["mapStyle", "string | StyleSpecification", "OpenFreeMap liberty", "OPENFREEMAP lists liberty, bright, positron, dark, fiord."],
      ["theme", '"light" | "dark"', '"light"', "Picks liberty or dark."],
      ["tileUrl", "string", "", "Raster tiles instead: {z} {x} {y}, optional {s} and {r}."],
      ["attribution", "ReactNode", "", "Your provider's credit when you change the style."],
      ["rotate / pitch / bearing", "boolean / number / number", "false / 0 / 0", "Tilt and turn, e.g. pitch={50} for 3D buildings."],
      ["workerUrl", "string", "jsDelivr", "Self-host MapLibre's worker."],
      ["gestures", '"cooperative" | "greedy"', '"cooperative"', ""],
      ["controls", "boolean", "true", "+ / − buttons."],
      ["onMoveEnd / onClick", "(view) / (latLng)", "", ""],
      ["labels", "{ zoomIn, zoomOut, wheelHint, touchHint… }", "", ""],
      ["MapMarker", "{ position, anchor?, children }", "", "Anything placed at a point."],
      ["MapPath", "{ points, closed?, color?, width?, fill?, dashed?, progress?, onClick? }", "", "Lines and areas."],
    ],
  },
  {
    id: "contact-map",
    name: "ContactMap",
    group: "Maps",
    path: "animbits/contact-map",
    summary:
      "A \"find us\" section: the map flies in over the city the first time it's seen, a pin drops onto your place with a pulse, and a card shows your name, address and hours with buttons for directions, Google Maps and OpenStreetMap.",
    example: `import { ContactMap } from "animbits/contact-map";

<ContactMap
  position={[23.7461, 90.3742]}
  name="Oxbow Studio"
  address={<>House 12, Road 4, Dhanmondi<br />Dhaka 1205</>}
  details={<>Sun–Thu, 10 am to 7 pm</>}
/>`,
    props: [
      ["position", "[lat, lng]", "", ""],
      ["name / address / details", "string / ReactNode", "", "The card."],
      ["zoom", "number", "16", ""],
      ["intro", "boolean", "true", "Fly in on first view."],
      ["color", "string", '"#f2b705"', "Pin."],
      ["theme", '"light" | "dark"', '"light"', ""],
      ["height", "number | string", "460", ""],
      ["mapStyle / tileUrl / attribution", "", "", "See MapView."],
      ["labels", "{ google, osm, directions }", "", ""],
    ],
  },
  {
    id: "store-locator",
    name: "StoreLocator",
    group: "Maps",
    path: "animbits/store-locator",
    summary:
      "A branch finder for shops, banks, clinics and restaurant chains: a searchable list beside a map. Hovering a branch lights up its pin, choosing one flies there with a card (directions, call), \"Near me\" sorts branches by distance, and nearby pins group into a bubble when zoomed out.",
    example: `import { StoreLocator } from "animbits/store-locator";

<StoreLocator
  height={600}
  stores={[
    { id: "dh27", name: "Nodi Coffee Dhanmondi 27", position: [23.7563, 90.3735],
      address: "House 41, Road 27", hours: "8 am – 11 pm", phone: "+880 1700 000001", tags: ["Parking"] },
  ]}
/>`,
    notes: ["Location is asked for only when someone presses Near me.", "Built on MapView: needs npm i maplibre-gl, and uses OpenFreeMap's free maps unless you pass mapStyle."],
    props: [
      ["stores", "{ id, name, position, address?, phone?, hours?, tags?, href? }[]", "", ""],
      ["height", "number | string", "560", ""],
      ["color", "string", '"#f2b705"', "Pins."],
      ["theme / mapStyle / tileUrl / attribution", "", "", "See MapView."],
      ["onSelect", "(store | null) => void", "", ""],
      ["labels", "{ search, nearMe, results, directions, call… }", "", "e.g. Bangla."],
    ],
  },
  {
    id: "delivery-zones",
    name: "DeliveryZones",
    group: "Maps",
    path: "animbits/delivery-zones",
    summary:
      "Delivery areas on a map, each with its fee and time. Visitors tap the map, use their location, or search an address to see which zone they're in and what delivery costs. Made for shops that charge differently inside and outside Dhaka.",
    example: `import { DeliveryZones } from "animbits/delivery-zones";

<DeliveryZones
  countryCodes={["bd"]}
  outside={{ fee: 150, time: "3–5 days" }}
  zones={[
    { id: "north", name: "Dhaka North", fee: 60, time: "Same day", polygon: [[23.80, 90.355], …] },
  ]}
/>`,
    notes: [
      "Address search uses OpenStreetMap's Nominatim by default: it searches only when the form is sent, at most once a second for the whole site, and remembers results, as its usage policy (operations.osmfoundation.org/policies/nominatim) requires; autocomplete isn't allowed. For busy sites pass your own geocode function.",
      "Built on MapView: needs npm i maplibre-gl, and uses OpenFreeMap's free maps unless you pass mapStyle.",
    ],
    props: [
      ["zones", "{ id, name, polygon, fee, time?, color? }[]", "", ""],
      ["outside", "{ fee, time? }", "", "Leave out if you don't deliver outside."],
      ["geocode", "(query) => Promise<[lat, lng] | null> | false", "Nominatim", ""],
      ["countryCodes", "string[]", "", 'e.g. ["bd"].'],
      ["formatFee", "(n) => string", "৳n", ""],
      ["height / theme / mapStyle / tileUrl / attribution", "", "", ""],
      ["onCheck", "({ point, zone }) => void", "", ""],
      ["labels", "{ search, check, myLocation, … }", "", ""],
    ],
  },
  {
    id: "listings-map",
    name: "ListingsMap",
    group: "Maps",
    path: "animbits/listings-map",
    summary:
      "Property or rental listings on a real map: price tags (৳45L, ৳1.2Cr) that group into bubbles when zoomed out, type and price filters, a list that follows the map as you move it, and a card for each listing. Hovering a card lights up its price tag, and the reverse.",
    example: `import { ListingsMap } from "animbits/listings-map";

<ListingsMap
  priceRanges={[{ label: "Under ৳1Cr", max: 10000000 }, { label: "Over ৳1Cr", min: 10000000 }]}
  listings={[
    { id: "l1", position: [23.7935, 90.4152], price: 32000000, title: "Lake-view apartment, Gulshan 2",
      type: "Apartment", facts: ["4 beds", "2,650 sq ft"], image: "/l1.webp", href: "/listings/l1" },
  ]}
/>`,
    notes: ["Built on MapView: needs npm i maplibre-gl, and uses OpenFreeMap's free maps unless you pass mapStyle."],
    props: [
      ["listings", "{ id, position, price, title, type?, image?, facts?, address?, href? }[]", "", ""],
      ["priceRanges", "{ label, min?, max? }[]", "[]", "Filter chips."],
      ["formatShort / formatFull", "(n) => string", "lakh / crore", ""],
      ["height / color / theme / mapStyle / tileUrl / attribution", "", "", ""],
      ["onSelect", "(listing | null) => void", "", ""],
      ["labels", "{ all, moveSearch, results, none, view }", "", ""],
    ],
  },
  {
    id: "story-map",
    name: "StoryMap",
    group: "Maps",
    path: "animbits/story-map",
    summary:
      "A story told on a map: as you scroll through the chapters, the map flies from place to place and the route draws itself between them. For company histories, tours and journeys. The map sticks beside the text (above it on phones), and every chapter stays readable as plain text.",
    example: `import { StoryMap } from "animbits/story-map";

<StoryMap
  chapters={[
    { id: "a", pin: "2019", title: "Two people, one room", position: [23.7461, 90.3742], zoom: 15, body: <p>…</p> },
    { id: "b", pin: "2022", title: "A studio in Chattogram", position: [22.3569, 91.8217], zoom: 13, body: <p>…</p> },
  ]}
/>`,
    notes: ["Built on MapView: needs npm i maplibre-gl, and uses OpenFreeMap's free maps unless you pass mapStyle."],
    props: [
      ["chapters", "{ id, title, body?, position, zoom?, pin?, image? }[]", "", ""],
      ["route", "boolean", "true", "Draw the route through chapters."],
      ["top", "number", "0", "px from the top where the map sticks."],
      ["color / theme / mapStyle / tileUrl / attribution", "", "", ""],
      ["chapterClassName", "string", "", ""],
    ],
  },
  {
    id: "live-tracker",
    name: "LiveTracker",
    group: "Maps",
    path: "animbits/live-tracker",
    summary:
      "Order tracking: a rider moves along the delivery route, the road behind turns solid, and a panel shows the time left and the order's steps. Feed it progress from your server and the rider glides smoothly between updates, with the map following when they near the edge.",
    example: `import { LiveTracker } from "animbits/live-tracker";

<LiveTracker
  route={routeFromYourServer}       // [lat, lng][]
  progress={order.progress}         // 0–1, updated as positions arrive
  step={2}
  eta="12 min"
  detail="Rakib · Order #4821"
/>`,
    notes: ["It doesn't fetch routes itself: routing services have their own limits, so get the route from your server.", "Built on MapView: needs npm i maplibre-gl, and uses OpenFreeMap's free maps unless you pass mapStyle."],
    props: [
      ["route", "[lat, lng][]", "", ""],
      ["progress", "number", "", "0–1 along the route."],
      ["steps / step", "string[] / number", "4 steps / 2", ""],
      ["eta / detail", "ReactNode", "", ""],
      ["follow", "boolean", "true", "Keep the rider in view."],
      ["color / height / theme / mapStyle / tileUrl / attribution", "", "", ""],
      ["labels", "{ eta, from, to }", "", ""],
    ],
  },
  {
    id: "logo-marquee",
    name: "LogoMarquee",
    group: "Logos",
    path: "animbits/logo-marquee",
    summary:
      "Client or partner logos in endless rows. Rows run in opposite directions, speed up as the page scrolls (and follow its direction), slow down on hover, and can be dragged or swiped. Logos stay grey until hovered, every logo is set to the same height, and the loop has no gaps whether you have 5 logos or 50.",
    example: `import { LogoMarquee } from "animbits/logo-marquee";

<LogoMarquee
  rows={2}
  mono="white"            // one-colour logos on a dark background
  logos={[
    { name: "Nodi Coffee", src: "/logos/nodi.svg", href: "/work/nodi" },
    { name: "Riverline", src: "/logos/riverline.svg" },
    // …
  ]}
/>`,
    notes: [
      "It pauses off-screen, stops while a logo has keyboard focus (and brings it into view), and shows a still grid with reduced motion.",
      "Screen readers get one list of names; the copies that make the loop are hidden from them.",
    ],
    props: [
      ["logos", "{ name, src?, node?, href? }[]", "", "An image, or your own element such as an inline SVG."],
      ["rows", "number", "1", "Logos are shared out across rows."],
      ["speed", "number", "40", "px per second."],
      ["direction", '"left" | "right"', '"left"', "First row; the next goes the other way."],
      ["gap", "number", "64", "px between logos."],
      ["logoHeight / logoMaxWidth", "number", "36 / 170", "Keeps logos even."],
      ["scrollBoost", "boolean", "true", "Faster while scrolling."],
      ["hoverSpeed", "number", "0.25", "0 stops on hover."],
      ["draggable", "boolean", "true", ""],
      ["fade", "boolean", "true", "Soft edges."],
      ["color", '"hover" | "always" | "never"', '"hover"', "When logos show their colours."],
      ["mono", '"grey" | "white" | "black"', '"grey"', "Look when not in colour."],
      ["label", "string", '"Our clients"', ""],
    ],
  },
  {
    id: "logo-showcase",
    name: "LogoShowcase",
    group: "Logos",
    path: "animbits/logo-showcase",
    summary:
      "A grid of client logos where each opens a small card with a result, a quote and a link to the case study. Hover or focus opens it on desktop and a tap on phones; the card glides from logo to logo and the others dim. Made for agency and studio sites.",
    example: `import { LogoShowcase } from "animbits/logo-showcase";

<LogoShowcase
  columns={4}
  logos={[
    {
      name: "Nodi Coffee", src: "/logos/nodi.svg", tag: "Brand, online shop",
      stat: { value: "+38%", label: "online sales in six months" },
      quote: "Orders doubled on launch week.", person: "Farhana Akter", role: "Founder",
      href: "/work/nodi",
    },
    { name: "Riverline", src: "/logos/riverline.svg" },   // no card: just a logo
  ]}
/>`,
    notes: [
      "Each logo is a button that opens its card, and the card's link comes next in the tab order. Escape or a tap outside closes it.",
    ],
    props: [
      ["logos", "{ name, src?, node?, stat?, quote?, person?, role?, tag?, href?, linkLabel? }[]", "", ""],
      ["columns / mobileColumns", "number", "4 / 2", ""],
      ["cellHeight", "string", '"128px"', ""],
      ["logoHeight / logoMaxWidth", "number", "40 / 160", ""],
      ["color / mono", "", '"hover" / "grey"', "As LogoMarquee."],
      ["accent", "string", '"#f2b705"', "Stat and link underline."],
      ["linkLabel", "string", '"Read the case study"', ""],
      ["cardClassName", "string", "", "Restyle the card."],
    ],
  },
  {
    id: "logo-orbit",
    name: "LogoOrbit",
    group: "Logos",
    path: "animbits/logo-orbit",
    summary:
      "Your logo in the middle with partner or integration logos circling it on rings that turn at different speeds and in opposite directions. Hovering or focusing a logo pauses its ring, shows its name and draws a line to it from the centre. For \"works with\" and integrations sections.",
    example: `import { LogoOrbit } from "animbits/logo-orbit";

<LogoOrbit
  center={<img src="/logo.svg" alt="tarapay" width={120} />}
  rings={2}
  mono="white"
  logos={[
    { name: "Shapla Bank", src: "/logos/shapla.svg" },
    { name: "Nodi Coffee", src: "/logos/nodi.svg", href: "/partners/nodi" },
    // …
  ]}
/>`,
    notes: [
      "Logos are shared out across rings, more on the bigger ones. On phones the badges shrink to fit.",
      "Every logo can be reached with Tab (focus pauses its ring), and on touch screens a tap shows the name. It pauses off-screen and stands still with reduced motion.",
    ],
    props: [
      ["logos", "{ name, src?, node?, href? }[]", "", ""],
      ["center", "ReactNode", "", "Your logo or anything else."],
      ["rings", "number", "2", "1 to 4."],
      ["speed", "number", "9", "Degrees per second, inner ring."],
      ["size", "string", '"min(620px, 100%)"', "It's always square."],
      ["badgeSize", "number", "68", "px."],
      ["showRings / beam", "boolean", "true / true", ""],
      ["color / mono", "", '"hover" / "grey"', "As LogoMarquee."],
      ["accent", "string", '"#f2b705"', "Beam and highlight."],
      ["label", "string", '"Works with"', ""],
    ],
  },
  {
    id: "logo-filter",
    name: "LogoFilter",
    group: "Logos",
    path: "animbits/logo-filter",
    summary:
      "Client logos with industry tabs (All, Banking, Retail…). Switching tabs moves the logos instead of jumping: the ones that stay glide into their new places, new ones grow in, the rest fade out, and the grid's height eases to fit. A count shows how many are in the tab.",
    example: `import { LogoFilter } from "animbits/logo-filter";

<LogoFilter
  categories={["Food", "Finance", "Travel", "Health"]}
  countLabel={(n, tab) => \`\${n} clients\`}
  logos={[
    { name: "Nodi Coffee", src: "/logos/nodi.svg", category: "Food" },
    { name: "tarapay", src: "/logos/tara.svg", category: ["Finance", "Retail"] },
  ]}
/>`,
    notes: ["Tabs are buttons that say which one is pressed, and screen readers hear the new count after each switch."],
    props: [
      ["logos", "{ name, src?, node?, href?, category }[]", "", "category: a string or several."],
      ["categories", "string[]", "in order found", "Tab order."],
      ["allLabel", "string | null", '"All"', "null leaves the All tab out."],
      ["columns / mobileColumns", "number", "5 / 3", ""],
      ["cellHeight", "string", '"112px"', ""],
      ["logoHeight / logoMaxWidth", "number", "34 / 150", ""],
      ["color / mono", "", '"hover" / "grey"', ""],
      ["accent", "string", '"#f2b705"', "Selected tab."],
      ["countLabel", "(n, tab) => string | null", '"n clients"', ""],
    ],
  },
  {
    id: "hero-mask",
    name: "HeroMaskSlider",
    group: "Heroes",
    path: "animbits/hero-mask",
    summary:
      "Full-screen hero slider for property and project pages. A slanted mask sweeps across the hero, led by a thin band of light, while the new image settles from a slow zoom. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroMaskSlider } from "animbits/hero-mask";

<HeroMaskSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-circle",
    name: "HeroCircleSlider",
    group: "Heroes",
    path: "animbits/hero-circle",
    summary:
      "Full-screen hero slider for property and project pages. The next property opens as a circle from wherever you click, tap or swipe, with a ripple ring running ahead of it. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroCircleSlider } from "animbits/hero-circle";

<HeroCircleSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-cube",
    name: "HeroCubeSlider",
    group: "Heroes",
    path: "animbits/hero-cube",
    summary:
      "Full-screen hero slider for property and project pages. The hero turns like a 3D cube, pulling back a little mid-turn so you feel the depth. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroCubeSlider } from "animbits/hero-cube";

<HeroCubeSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-flip",
    name: "HeroFlipSlider",
    group: "Heroes",
    path: "animbits/hero-flip",
    summary:
      "Full-screen hero slider for property and project pages. Vertical panels flip over in 3D one after another, with the next image printed on their backs. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroFlipSlider } from "animbits/hero-flip";

<HeroFlipSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-blinds",
    name: "HeroBlindsSlider",
    group: "Heroes",
    path: "animbits/hero-blinds",
    summary:
      "Full-screen hero slider for property and project pages. Blinds open across the screen, each one sliding its slice of the next image into place. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroBlindsSlider } from "animbits/hero-blinds";

<HeroBlindsSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-tiles",
    name: "HeroTilesSlider",
    group: "Heroes",
    path: "animbits/hero-tiles",
    summary:
      "Full-screen hero slider for property and project pages. The next image builds up from tiles that pop in, rippling outward from where you click. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroTilesSlider } from "animbits/hero-tiles";

<HeroTilesSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-doors",
    name: "HeroDoorsSlider",
    group: "Heroes",
    path: "animbits/hero-doors",
    summary:
      "Full-screen hero slider for property and project pages. The current image swings open like a pair of doors onto the next property. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroDoorsSlider } from "animbits/hero-doors";

<HeroDoorsSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-parallax",
    name: "HeroParallaxSlider",
    group: "Heroes",
    path: "animbits/hero-parallax",
    summary:
      "Full-screen hero slider for property and project pages. Slides push across while each image travels at half speed inside its frame, for a deep, filmic slide. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroParallaxSlider } from "animbits/hero-parallax";

<HeroParallaxSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-stack",
    name: "HeroStackSlider",
    group: "Heroes",
    path: "animbits/hero-stack",
    summary:
      "Full-screen hero slider for property and project pages. Slides behave like a stack of cards in 3D: the current one lifts toward you and away while the next rises from behind. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroStackSlider } from "animbits/hero-stack";

<HeroStackSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "hero-liquid",
    name: "HeroLiquidSlider",
    group: "Heroes",
    path: "animbits/hero-liquid",
    summary:
      "Full-screen hero slider for property and project pages. A liquid, noise-driven dissolve with a light colour split, drawn on the GPU with WebGL. Falls back to a crossfade. Autoplay with progress bars and a pause button, arrows, swipe, keyboard, captions that rise in line by line, and a card that previews the next slide.",
    example: `import { HeroLiquidSlider } from "animbits/hero-liquid";

<HeroLiquidSlider
  slides={[
    {
      image: "/projects/lakeview.webp",
      alt: "Lakeview Residences at dusk",
      title: "Lakeview\\nResidences",          // \\n starts a new line
      text: "Gulshan 2, Dhaka · Handover 2027",
      meta: ["3–4 bed apartments", "From ৳3.2Cr"],
      cta: { label: "Book a visit", href: "/lakeview" },
    },
    // …
  ]}
/>`,
    notes: [
      "Autoplay pauses on hover, while keyboard focus is inside, off-screen and in background tabs. With reduced motion the slides crossfade and the slow zoom is off.",
      "Every control can be hidden (showProgress, showPause, showArrows, showCounter, nextCard); swipe and the arrow keys keep working.",
      "Images are plain <img> tags (object-fit: cover), so Next.js static imports, CDN URLs and srcset all work.",
    ],
    props: [
      ["slides", "{ image, alt?, title, text?, meta?, cta?, label? }[]", "", "title can hold \\n line breaks."],
      ["autoplay", "boolean", "true", "Move on by itself."],
      ["interval", "number", "6500", "How long each slide stays, ms."],
      ["duration", "number", "per slider", "How long the transition takes, ms."],
      ["pauseOnHover", "boolean", "true", "Autoplay also pauses while keyboard focus is inside."],
      ["kenBurns / zoom", "boolean / number", "true / 0.06", "Slow zoom while a slide shows."],
      ["startIndex", "number", "0", ""],
      ["showProgress / showPause / showArrows / showCounter", "boolean", "true", "Hide any of the controls."],
      ["height", "string", '"min(100svh, 920px)"', ""],
      ["nextCard", "boolean", "true", "Card showing the next slide."],
      ["shade", "number", "0.55", "Darkening behind the text, 0–1."],
      ["accent", "string", '"#ffffff"', "Progress bars and focus ring."],
      ["label / labels", "", "", "Accessible names, e.g. in Bangla."],
      ["onChange", "(index) => void", "", ""],
    ],
  },
  {
    id: "building-selector",
    name: "BuildingSelector",
    group: "Real estate",
    path: "animbits/building-selector",
    summary:
      "Pick a floor on the building itself. Hovering or focusing a floor lights it up on the render and shows how many apartments are left and from what price, with a filling bar; sold-out floors are greyed and can't be picked. The floors sweep up bottom to top when it scrolls into view, and a floor list beside it works with the keyboard.",
    example: `import { BuildingSelector } from "animbits/building-selector";

<BuildingSelector
  image="/meghna/elevation.webp"
  alt="Meghna Heights, front elevation"
  onSelect={(f) => router.push(\`/meghna/floors/\${f.id}\`)}
  floors={[
    // outlines as [x, y] points in % of the image
    { id: "9", label: "Floor 9", points: [[36, 47], [64, 47], [64, 44], [36, 44]], available: 4, total: 6, price: "From ৳3.4Cr" },
    { id: "10", label: "Floor 10", points: [[36, 44], [64, 44], [64, 41], [36, 41]], available: 0, total: 6 },
  ]}
/>`,
    notes: ["Floor outlines are polygons in percent, so they stay on the building at any size. Trace them once over your render (any image editor shows pixel positions; divide by the image size)."],
    props: [
      ["image / alt", "string", "", ""],
      ["floors", "{ id, label, points, available?, total?, price?, note?, href? }[]", "", "available: 0 marks it sold out."],
      ["color / soldColor", "string", '"#3b82f6" / "#9ca3af"', ""],
      ["list", "boolean", "true", "Floor list beside the image."],
      ["onSelect", "(floor) => void", "", ""],
      ["labels", "{ available, soldOut, view, floors }", "", ""],
    ],
  },
  {
    id: "panorama-viewer",
    name: "PanoramaViewer",
    group: "Real estate",
    path: "animbits/panorama-viewer",
    summary:
      "A 360° room viewer drawn with WebGL: drag or swipe to look around with a smooth fling, pinch or use the buttons to zoom, go full screen, and tap pulsing hotspots for details. It turns slowly until someone touches it. Takes any equirectangular (2:1) photo or render.",
    example: `import { PanoramaViewer } from "animbits/panorama-viewer";

<PanoramaViewer
  src="/tours/living-360.webp"
  alt="Living room, 360° view"
  hotspots={[
    { yaw: 0, pitch: -5, label: "Garden doors", text: "Full-height sliding glass, 4.2 m wide." },
    { yaw: 120, pitch: -20, label: "Oak floors" },
  ]}
/>`,
    notes: [
      "Arrow keys look around and + / − zoom once it has focus. Ctrl/⌘ + scroll zooms so the page still scrolls. With reduced motion it doesn't turn by itself.",
      "Without WebGL it shows the photo flat.",
    ],
    props: [
      ["src / alt", "string", "", "2:1 equirectangular image."],
      ["yaw / pitch / fov", "number", "0 / 0 / 80", "Starting view, degrees."],
      ["autoRotate", "number", "4", "Degrees per second; 0 is off."],
      ["hotspots", "{ yaw, pitch, label, text?, onClick? }[]", "[]", ""],
      ["height", "string", '"min(78vh, 640px)"', ""],
      ["labels", "{ hint, zoomIn, zoomOut, fullscreen }", "", ""],
    ],
  },
  {
    id: "mortgage-calculator",
    name: "MortgageCalculator",
    group: "Real estate",
    path: "animbits/mortgage-calculator",
    summary:
      "A home-loan calculator with four sliders (price, down payment, rate, years). The monthly payment counts to its new value as you drag and the ring re-splits into loan and interest, with the totals underneath.",
    example: `import { MortgageCalculator } from "animbits/mortgage-calculator";

<MortgageCalculator price={12000000} downPercent={20} rate={9.5} years={20} />`,
    notes: ["Uses the standard fixed-rate formula. Money shows in taka with Indian digit grouping by default; pass format for another currency."],
    props: [
      ["price / downPercent / rate / years", "number", "1.2Cr / 20 / 9.5 / 20", "Starting values."],
      ["priceRange", "[min, max]", "[20L, 10Cr]", ""],
      ["format", "(n) => string", "৳ en-IN", ""],
      ["colors", "[loan, interest]", '["#3b82f6", "#93c5fd"]', ""],
      ["onChange", "({ monthly, loan, interest, total }) => void", "", ""],
      ["labels", "{ price, down, rate, years, monthly, … }", "", ""],
    ],
  },
  {
    id: "property-card",
    name: "PropertyCard",
    group: "Real estate",
    path: "animbits/property-card",
    summary:
      "A listing card: move across the photo to flip through it (swipe on phones), save it with a heart that pops, and read price, address, beds, baths and size. The whole card is one link and lifts on hover.",
    example: `import { PropertyCard } from "animbits/property-card";

<PropertyCard
  href="/listings/gulshan-2-lakeview"
  images={[{ src: "/l/1.webp", alt: "Living room" }, { src: "/l/2.webp", alt: "Kitchen" }]}
  price="৳3.2Cr"
  title="Lake-view apartment"
  address="Road 90, Gulshan 2, Dhaka"
  beds={4} baths={3} area="2,650 sq ft"
  badges={["New"]}
/>`,
    notes: [],
    props: [
      ["images", "{ src, alt }[]", "", ""],
      ["title / price / priceNote / address", "", "", "priceNote e.g. \"/month\"."],
      ["beds / baths / area", "number / number / string", "", ""],
      ["badges", "string[]", "[]", ""],
      ["href", "string", "", "Makes the card a link."],
      ["saved / onSave", "boolean / (saved) => void", "", "Leave saved out to keep it inside."],
      ["accent", "string", '"#ef4444"', "Heart colour."],
    ],
  },
  {
    id: "floor-plan",
    name: "FloorPlan",
    group: "Real estate",
    path: "animbits/floor-plan",
    summary:
      "An interactive floor plan drawn in SVG. The walls draw themselves in when it scrolls into view, then hovering, focusing or tapping a room fills it and the panel beside it shows the room's name, size and photo.",
    example: `import { FloorPlan } from "animbits/floor-plan";

<FloorPlan
  viewBox="0 0 1000 700"
  title="3-bed, 1,850 sq ft"
  rooms={[
    { id: "living", name: "Living", size: "24 m²", points: [[0, 0], [450, 0], [450, 400], [0, 400]], image: "/plan/living.webp" },
    { id: "kitchen", name: "Kitchen", size: "11 m²", points: [[450, 0], [700, 0], [700, 250], [450, 250]] },
  ]}
/>`,
    notes: ["Rooms are polygons in your own plan units (set viewBox to match). Put doors, furniture or arrows as SVG children; they fade in after the walls."],
    props: [
      ["rooms", "{ id, name, size?, points, image?, imageAlt?, note? }[]", "", ""],
      ["viewBox", "string", "", "e.g. \"0 0 1000 700\"."],
      ["children", "SVG", "", "Doors, furniture, labels."],
      ["wall", "number", "10", "Wall thickness in plan units."],
      ["panel / title / summary", "", "true", "The side panel."],
      ["accent", "string", '"#3b82f6"', ""],
      ["onSelect", "(room) => void", "", ""],
    ],
  },
  {
    id: "floor-stack",
    name: "FloorStack",
    group: "Real estate",
    path: "animbits/floor-stack",
    summary:
      "A building's floors as a 3D stack of plates that spread apart as it scrolls into view. Hover or focus a level to lift it out of the stack; choose it and the whole stack turns to show that floor's plan face-on, with its details beside it.",
    example: `import { FloorStack } from "animbits/floor-stack";

<FloorStack
  levels={[                                   // bottom first
    { id: "g", label: "Ground", plan: "/plans/ground.svg", info: "Lobby, café and gym" },
    { id: "1", label: "Floor 1", plan: "/plans/typical.svg", facts: ["4 apartments", "From ৳2.9Cr"] },
  ]}
/>`,
    notes: ["plan can be an image URL or your own element (an inline SVG plan works well)."],
    props: [
      ["levels", "{ id, label, plan, info?, facts? }[]", "", "Bottom level first."],
      ["size", "number", "420", "Plate size in px."],
      ["gap", "number", "70", "Space between plates when apart."],
      ["accent / plate", "string", '"#3b82f6" / "#f4f5f7"', ""],
    ],
  },
  {
    id: "unit-table",
    name: "UnitTable",
    group: "Real estate",
    path: "animbits/unit-table",
    summary:
      "An availability table for a project: filter by bedrooms, switch to available units only, and sort by unit, floor, beds, size or price. Rows glide to their new places instead of jumping, and status shows as coloured pills.",
    example: `import { UnitTable } from "animbits/unit-table";

<UnitTable
  units={[
    { id: "9b", unit: "9B", floor: 9, beds: 3, area: 1850, price: 32500000, status: "available", facing: "Lake", href: "/units/9b" },
    { id: "9c", unit: "9C", floor: 9, beds: 4, area: 2650, price: 0, status: "sold" },
  ]}
/>`,
    notes: ["It's a real <table> with sortable column headers (aria-sort), so screen readers read it as a table."],
    props: [
      ["units", "{ id, unit, floor, beds, area, price, status, facing?, href? }[]", "", "status: available, reserved or sold."],
      ["format", "(n) => string", "৳ lakh / crore", ""],
      ["areaUnit", "string", '"sq ft"', ""],
      ["availableOnly", "boolean", "false", "Starting state of the switch."],
      ["accent", "string", '"#3b82f6"', ""],
      ["labels", "{ … }", "", "Every word, e.g. in Bangla."],
    ],
  },
];

export const groups = ["Page flow", "Heroes", "Real estate", "Text", "Scroll", "Images", "Commerce", "Forms", "Data", "Logos", "Maps", "Effects", "Showpieces"] as const;
