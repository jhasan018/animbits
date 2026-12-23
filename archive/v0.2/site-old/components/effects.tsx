"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";

// Every effect is loaded on demand (and only in the browser), so the page ships almost no JS up front.
const load = <T,>(fn: () => Promise<T>) => dynamic(fn as never, { ssr: false }) as T;

const SplitText = load(() => import("animbits/split-text").then((m) => m.SplitText));
const BlurText = load(() => import("animbits/blur-text").then((m) => m.BlurText));
const ShinyText = load(() => import("animbits/shiny-text").then((m) => m.ShinyText));
const ScrambleText = load(() => import("animbits/scramble-text").then((m) => m.ScrambleText));
const GradientText = load(() => import("animbits/gradient-text").then((m) => m.GradientText));
const Typewriter = load(() => import("animbits/typewriter").then((m) => m.Typewriter));
const RotatingWords = load(() => import("animbits/rotating-words").then((m) => m.RotatingWords));
const CountUp = load(() => import("animbits/count-up").then((m) => m.CountUp));
const CircularText = load(() => import("animbits/circular-text").then((m) => m.CircularText));
const GlitchText = load(() => import("animbits/glitch-text").then((m) => m.GlitchText));
const TextPressure = load(() => import("animbits/text-pressure").then((m) => m.TextPressure));
const ParticleMorph = load(() => import("animbits/particle-morph").then((m) => m.ParticleMorph));
const DistortText = load(() => import("animbits/distort-text").then((m) => m.DistortText));
const TextDissolve = load(() => import("animbits/text-dissolve").then((m) => m.TextDissolve));
const MagneticButton = load(() => import("animbits/magnetic-button").then((m) => m.MagneticButton));
const SpotlightCursor = load(() => import("animbits/spotlight-cursor").then((m) => m.SpotlightCursor));
const Aurora = load(() => import("animbits/aurora").then((m) => m.Aurora));
const Particles = load(() => import("animbits/particles").then((m) => m.Particles));
const Starfield = load(() => import("animbits/starfield").then((m) => m.Starfield));
const Waves = load(() => import("animbits/waves").then((m) => m.Waves));
const DotGrid = load(() => import("animbits/dot-grid").then((m) => m.DotGrid));
const MeshGradient = load(() => import("animbits/mesh-gradient").then((m) => m.MeshGradient));
const Metaballs = load(() => import("animbits/metaballs").then((m) => m.Metaballs));
const LiquidChrome = load(() => import("animbits/liquid-chrome").then((m) => m.LiquidChrome));
const Tunnel3D = load(() => import("animbits/tunnel-3d").then((m) => m.Tunnel3D));
const GridDistortion = load(() => import("animbits/grid-distortion").then((m) => m.GridDistortion));
const SynthwaveScene = load(() => import("animbits/synthwave-scene").then((m) => m.SynthwaveScene));
const Galaxy = load(() => import("animbits/galaxy").then((m) => m.Galaxy));
const NoiseSphere = load(() => import("animbits/noise-sphere").then((m) => m.NoiseSphere));
const ImageDistortion = load(() => import("animbits/image-distortion").then((m) => m.ImageDistortion));
const GlassLens = load(() => import("animbits/glass-lens").then((m) => m.GlassLens));
const CircularGallery = load(() => import("animbits/circular-gallery").then((m) => m.CircularGallery));
const InfiniteGallery = load(() => import("animbits/infinite-gallery").then((m) => m.InfiniteGallery));
const CoverFlow = load(() => import("animbits/cover-flow").then((m) => m.CoverFlow));
const StackedCards = load(() => import("animbits/stacked-cards").then((m) => m.StackedCards));
const TiltCard = load(() => import("animbits/tilt-card").then((m) => m.TiltCard));
const SpotlightCard = load(() => import("animbits/spotlight-card").then((m) => m.SpotlightCard));
const Marquee = load(() => import("animbits/marquee").then((m) => m.Marquee));
const BorderBeam = load(() => import("animbits/border-beam").then((m) => m.BorderBeam));
const Dock = load(() => import("animbits/dock").then((m) => m.Dock));
const ScrollReveal = load(() => import("animbits/scroll-reveal").then((m) => m.ScrollReveal));
const Parallax = load(() => import("animbits/parallax").then((m) => m.Parallax));

export type CursorEffect = "fluid-cursor" | "cursor-trail" | "blob-cursor" | "click-spark";

export type Effect = {
  id: string;
  name: string;
  group: GroupId;
  size: "s" | "m" | "l" | "xl";
  blurb: string;
  needs?: "three" | "WebGL2";
  hint?: string;
  replay?: boolean;
  cursor?: CursorEffect;
  render?: () => ReactNode;
};

export type GroupId = "text" | "cursor" | "backgrounds" | "scenes" | "images" | "components";

export const groups: { id: GroupId; name: string; blurb: string }[] = [
  { id: "text", name: "Text", blurb: "Headlines that type, scramble, glitch, burn and flow. The real text stays in the page for screen readers and search." },
  { id: "cursor", name: "Cursor", blurb: "Effects that follow the pointer. The page-wide ones can be switched on from the toolbar to try them everywhere." },
  { id: "backgrounds", name: "Backgrounds", blurb: "Animated backdrops that fill their section and pause when scrolled out of view." },
  { id: "scenes", name: "3D scenes", blurb: "Full three.js scenes with glow, for hero sections." },
  { id: "images", name: "Images and galleries", blurb: "Liquid and glass effects for your images, plus four ways to browse a set of them." },
  { id: "components", name: "Components", blurb: "Cards, rows and wrappers that bring ordinary layout to life." },
];

const photos = ["Ember", "Lagoon", "Aurora", "Neon", "Saffron", "Glacier", "Dusk", "Fern"].map((n, i) => ({
  src: `/gallery-${i + 1}.jpg`,
  alt: `${n}, an abstract gradient artwork`,
}));

function WarpStarfield() {
  const [warp, setWarp] = useState(false);
  return (
    <div style={{ position: "absolute", inset: 0 }} onPointerEnter={() => setWarp(true)} onPointerLeave={() => setWarp(false)}>
      <Starfield speed={warp ? 8 : 1} />
    </div>
  );
}



export const effects: Effect[] = [
  // ---------- Text ----------
  { id: "particle-morph", name: "ParticleMorph", group: "text", size: "xl", needs: "WebGL2", blurb: "Thousands of particles form a word, scatter from the cursor and swirl into the next word.", hint: "Sweep the cursor through the letters",
    render: () => <div style={{ width: "100%", height: "100%" }}><ParticleMorph words={["BITS", "OF", "MOTION"]} height="100%" /></div> },
  { id: "distort-text", name: "DistortText", group: "text", size: "m", needs: "WebGL2", blurb: "A real headline that ripples like liquid and splits into RGB when you move fast.", hint: "Move across the text",
    render: () => <DistortText className="demo-xl" text="Liquid type" /> },
  { id: "text-dissolve", name: "TextDissolve", group: "text", size: "m", needs: "WebGL2", blurb: "Text burns away with a glowing edge and rising sparks, on scroll, on hover or on a loop.", hint: "Hover to burn it, leave to reform it",
    render: () => <TextDissolve className="demo-l" text="Burn after reading" trigger="hover" /> },
  { id: "glitch-text", name: "GlitchText", group: "text", size: "s", needs: "WebGL2", blurb: "Torn blocks, RGB tearing, scanlines and static.",
    render: () => <GlitchText className="demo-l" text="SIGNAL LOST" /> },
  { id: "shiny-text", name: "ShinyText", group: "text", size: "s", blurb: "A sweeping sheen over holographic foil that shifts with the cursor.",
    render: () => <ShinyText className="demo-l" text="Holographic" color="#d4d4d8" holoIntensity={0.75} /> },
  { id: "text-pressure", name: "TextPressure", group: "text", size: "s", blurb: "Letters swell in weight and width as the cursor comes close. Needs a variable font.", hint: "Move over the letters",
    render: () => <TextPressure className="demo-flex" text="PRESS" /> },
  { id: "split-text", name: "SplitText", group: "text", size: "s", replay: true, blurb: "Letters or words rise into place, one after another, when scrolled into view.",
    render: () => <SplitText className="demo-l" text="Letters rise into place" /> },
  { id: "blur-text", name: "BlurText", group: "text", size: "s", replay: true, blurb: "Words come out of a blur, one at a time.",
    render: () => <BlurText className="demo-l" text="Out of the fog" /> },
  { id: "scramble-text", name: "ScrambleText", group: "text", size: "s", replay: true, blurb: "Random characters settle into the real text, on view or on hover.", hint: "Hover to decrypt again",
    render: () => <ScrambleText className="demo-l" text="ACCESS GRANTED" trigger="both" /> },
  { id: "gradient-text", name: "GradientText", group: "text", size: "s", blurb: "A gradient that flows through the letters.",
    render: () => <GradientText className="demo-l" text="Flowing color" /> },
  { id: "typewriter", name: "Typewriter", group: "text", size: "s", blurb: "Types, holds, deletes and moves on to the next line, with a blinking caret.",
    render: () => <div className="demo-l">Built for <Typewriter text={["portfolios", "launches", "landing pages"]} /></div> },
  { id: "rotating-words", name: "RotatingWords", group: "text", size: "s", blurb: "One word in a sentence slides to the next.",
    render: () => <RotatingWords className="demo-l" before="Make it" words={["move", "glow", "flow", "pop"]} wordClassName="hi" /> },
  { id: "count-up", name: "CountUp", group: "text", size: "s", replay: true, blurb: "Numbers count up when they scroll into view, with separators and decimals.",
    render: () => <div className="demo-xl"><CountUp to={1284930} /></div> },
  { id: "circular-text", name: "CircularText", group: "text", size: "s", blurb: "Text around a ring that spins faster on hover.", hint: "Hover the ring",
    render: () => <CircularText text="ANIMBITS • MOTION • BITS • " size={200} className="demo-m"><span className="demo-l">46</span></CircularText> },

  // ---------- Cursor ----------
  { id: "fluid-cursor", name: "FluidCursor", group: "cursor", size: "m", needs: "WebGL2", cursor: "fluid-cursor", blurb: "A real fluid simulation the cursor stirs ink into, across the whole page." },
  { id: "cursor-trail", name: "CursorTrail", group: "cursor", size: "m", needs: "WebGL2", cursor: "cursor-trail", hint: "Needs a mouse or trackpad", blurb: "A neon ribbon that follows the cursor and sheds sparks when you move fast." },
  { id: "blob-cursor", name: "BlobCursor", group: "cursor", size: "s", cursor: "blob-cursor", hint: "Needs a mouse or trackpad", blurb: "A gooey blob that lags behind the pointer and can invert what it passes over." },
  { id: "click-spark", name: "ClickSpark", group: "cursor", size: "s", needs: "WebGL2", cursor: "click-spark", blurb: "Every click throws glowing sparks with gravity, plus a shockwave ring." },
  { id: "spotlight-cursor", name: "SpotlightCursor", group: "cursor", size: "s", blurb: "A soft light, or a flashlight in the dark, that follows the cursor over a section.", hint: "Move the cursor here",
    render: () => <><SpotlightCursor mode="flashlight" size={200} darkness={0.92} /><div className="demo-l" style={{ background: "linear-gradient(120deg, #22d3ee, #a78bfa, #f472b6)", WebkitBackgroundClip: "text", color: "transparent" }}>Find the light</div></> },
  { id: "magnetic-button", name: "MagneticButton", group: "cursor", size: "s", blurb: "Wrap any button and it leans toward the cursor when it comes near.", hint: "Move near the button",
    render: () => <MagneticButton strength={0.5} radius={120}><button className="demo-button" type="button">Get started</button></MagneticButton> },

  // ---------- Backgrounds ----------
  { id: "particles", name: "Particles", group: "backgrounds", size: "l", needs: "WebGL2", blurb: "Tens of thousands of particles flowing through a current, simulated on the GPU. The cursor stirs a vortex.", hint: "Move the cursor through the flow",
    render: () => <Particles /> },
  { id: "aurora", name: "Aurora", group: "backgrounds", size: "s", needs: "WebGL2", blurb: "Curtains of northern light.", render: () => <Aurora /> },
  { id: "starfield", name: "Starfield", group: "backgrounds", size: "m", needs: "WebGL2", blurb: "Stars streaming past. Raise the speed and it jumps to hyperspace.", hint: "Hover for warp speed",
    render: () => <WarpStarfield /> },
  { id: "liquid-chrome", name: "LiquidChrome", group: "backgrounds", size: "m", needs: "WebGL2", blurb: "Mercury-like chrome blobs that merge, with one following the cursor.", render: () => <LiquidChrome /> },
  { id: "waves", name: "Waves", group: "backgrounds", size: "l", needs: "WebGL2", blurb: "Glowing silk ribbons that lift around the cursor.", render: () => <Waves /> },
  { id: "mesh-gradient", name: "MeshGradient", group: "backgrounds", size: "s", needs: "WebGL2", blurb: "Four colors drifting and blending, with film grain.", render: () => <MeshGradient /> },
  { id: "dot-grid", name: "DotGrid", group: "backgrounds", size: "m", needs: "WebGL2", blurb: "A grid of dots that lights up near the cursor. Click to send a shockwave.", hint: "Move and click",
    render: () => <DotGrid /> },
  { id: "metaballs", name: "Metaballs", group: "backgrounds", size: "m", needs: "WebGL2", blurb: "Liquid blobs that merge, with one that follows the cursor.", render: () => <Metaballs /> },

  // ---------- 3D scenes ----------
  { id: "synthwave-scene", name: "SynthwaveScene", group: "scenes", size: "xl", needs: "three", blurb: "Drive down a neon grid between wireframe mountains toward a striped sun.", hint: "Move the cursor to steer",
    render: () => <SynthwaveScene /> },
  { id: "galaxy", name: "Galaxy", group: "scenes", size: "m", needs: "three", blurb: "A spiral galaxy of over 100,000 stars, all moved on the GPU.", render: () => <Galaxy /> },
  { id: "noise-sphere", name: "NoiseSphere", group: "scenes", size: "m", needs: "three", blurb: "A slowly oozing orb that churns faster as the cursor gets close.", render: () => <NoiseSphere /> },
  { id: "tunnel-3d", name: "Tunnel3D", group: "scenes", size: "m", needs: "three", blurb: "An endless flight through a wireframe tunnel.", render: () => <Tunnel3D /> },
  { id: "grid-distortion", name: "GridDistortion", group: "scenes", size: "m", needs: "three", blurb: "A rippling perspective floor that ripples under the cursor too.", render: () => <GridDistortion /> },

  // ---------- Images ----------
  { id: "image-distortion", name: "ImageDistortion", group: "images", size: "m", needs: "WebGL2", blurb: "Drag across an image and it smears like wet paint, then settles.", hint: "Drag the cursor across",
    render: () => <div className="fill"><ImageDistortion src="/demo-landscape.jpg" alt="Sunset over layered purple hills" style={{ width: "100%", height: "100%" }} /></div> },
  { id: "glass-lens", name: "GlassLens", group: "images", size: "m", needs: "WebGL2", blurb: "A glass lens that bends, magnifies and splits the light of what is under it.", hint: "Hover to move the lens",
    render: () => <div className="fill"><GlassLens src="/demo-poster.jpg" alt="Checkerboard poster with the word GLASS" style={{ width: "100%", height: "100%" }} /></div> },
  { id: "circular-gallery", name: "CircularGallery", group: "images", size: "xl", needs: "three", blurb: "An endless curved strip of images you can drag, swipe or browse with the arrow keys.", hint: "Drag sideways",
    render: () => <CircularGallery items={photos} height="100%" /> },
  { id: "infinite-gallery", name: "InfiniteGallery", group: "images", size: "m", needs: "three", blurb: "Fly through a tunnel of images. Drag to speed up.", hint: "Drag up to fly forward",
    render: () => <InfiniteGallery items={photos} height="100%" /> },
  { id: "cover-flow", name: "CoverFlow", group: "images", size: "m", blurb: "The classic 3D deck with reflections. Any content works as a card.", hint: "Drag, click a side card, or use the arrow keys",
    render: () => (
      <CoverFlow cardWidth={150} cardHeight={200} spacing={90} initialIndex={3}>
        {photos.map((p) => <div key={p.src} className="photo-card">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.src} alt={p.alt} /></div>)}
      </CoverFlow>
    ) },
  { id: "stacked-cards", name: "StackedCards", group: "images", size: "s", blurb: "A swipeable deck: drag the top card away and the next one steps up.", hint: "Drag the top card sideways",
    render: () => (
      <StackedCards width={170} height={220}>
        {photos.map((p) => <div key={p.src} className="photo-card">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={p.src} alt={p.alt} /></div>)}
      </StackedCards>
    ) },

  // ---------- Components ----------
  { id: "tilt-card", name: "TiltCard", group: "components", size: "s", blurb: "A card that tilts toward the cursor with a moving glare.", hint: "Hover the card",
    render: () => <TiltCard className="demo-card" maxTilt={16}><h4>Tilt me</h4><p>The card leans toward the cursor.</p></TiltCard> },
  { id: "spotlight-card", name: "SpotlightCard", group: "components", size: "s", blurb: "Its border and background light up where the cursor is.", hint: "Hover the card",
    render: () => <SpotlightCard className="demo-card"><h4>Spotlight</h4><p>Light follows the cursor along the edge.</p></SpotlightCard> },
  { id: "border-beam", name: "BorderBeam", group: "components", size: "s", blurb: "A light that travels around a card's border.",
    render: () => <div className="demo-card" style={{ position: "relative" }}><BorderBeam /><h4>Border beam</h4><p>Draws the eye without moving the layout.</p></div> },
  { id: "dock", name: "Dock", group: "components", size: "m", blurb: "A macOS-style dock whose icons magnify near the cursor.", hint: "Move along the dock",
    render: () => <Dock className="dock-panel" itemClassName="dock-tile" items={["🏠", "📁", "🎨", "🎵", "📷", "✉️", "⚙️"].map((icon, i) => ({ icon, label: ["Home", "Files", "Design", "Music", "Photos", "Mail", "Settings"][i] }))} /> },
  { id: "marquee", name: "Marquee", group: "components", size: "m", blurb: "An endless row of anything, with speed, direction and pause on hover.", hint: "Hover to pause",
    render: () => <div style={{ width: "100%" }}><Marquee speed={50}>{["Text", "Cursor", "Backgrounds", "3D", "Galleries", "Cards", "Dock", "Parallax"].map((t) => <span key={t} className="tag">{t}</span>)}</Marquee></div> },
  { id: "scroll-reveal", name: "ScrollReveal", group: "components", size: "s", blurb: "Children fade and slide in as they scroll into view, optionally one after another.", hint: "Scroll inside this box",
    render: () => <div className="scroller"><div style={{ height: 220 }} />{["First", "Second", "Third"].map((t) => <ScrollReveal key={t}><div className="demo-card"><h4>{t}</h4><p>Revealed on scroll.</p></div></ScrollReveal>)}<div style={{ height: 40 }} /></div> },
  { id: "parallax", name: "Parallax", group: "components", size: "s", blurb: "Children move slower or faster than the page as you scroll.", hint: "Scroll the page",
    render: () => <div style={{ display: "flex", gap: 14 }}><Parallax speed={0.25}><div className="tag">Far</div></Parallax><Parallax speed={0}><div className="tag">Normal</div></Parallax><Parallax speed={-0.25}><div className="tag">Near</div></Parallax></div> },
];
