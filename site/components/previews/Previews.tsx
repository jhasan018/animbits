"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ContextCursor } from "animbits/context-cursor";
import { Preloader } from "animbits/preloader";
import { Morph, TransitionLink } from "animbits/page-transition";
import { SectionMinimap } from "animbits/section-minimap";
import { ScrollStep, ScrollStory } from "animbits/scroll-story";
import { FrameScrub } from "animbits/frame-scrub";
import { Milestone, ScrollTimeline } from "animbits/scroll-timeline";
import { ScrollVelocityText } from "animbits/scroll-velocity-text";
import { PixelReveal } from "animbits/pixel-reveal";
import { MaskReveal } from "animbits/mask-reveal";
import { BeforeAfter } from "animbits/before-after";
import { VideoScrubCard } from "animbits/video-scrub-card";
import { Product360 } from "animbits/product-360";
import { CartBadge, flyToCart } from "animbits/fly-to-cart";
import { SwatchMorph } from "animbits/swatch-morph";
import { MorphButton } from "animbits/morph-button";
import { AnimatedField } from "animbits/animated-field";
import { RollingNumber } from "animbits/rolling-number";
import { OTPInput } from "animbits/otp-input";
import { StatChart } from "animbits/stat-chart";
import { RouteMap } from "animbits/route-map";
import { LogoWall } from "animbits/logo-wall";
import { LogoMarquee } from "animbits/logo-marquee";
import { LogoShowcase } from "animbits/logo-showcase";
import { LogoOrbit } from "animbits/logo-orbit";
import { HeroMaskSlider } from "animbits/hero-mask";
import { BuildingSelector } from "animbits/building-selector";
import { PanoramaViewer } from "animbits/panorama-viewer";
import { MortgageCalculator } from "animbits/mortgage-calculator";
import { PropertyCard } from "animbits/property-card";
import { FloorPlan } from "animbits/floor-plan";
import { FloorStack } from "animbits/floor-stack";
import { UnitTable } from "animbits/unit-table";
import floorShapes from "../../lib/floors.json";
import { HeroCircleSlider } from "animbits/hero-circle";
import { HeroCubeSlider } from "animbits/hero-cube";
import { HeroFlipSlider } from "animbits/hero-flip";
import { HeroBlindsSlider } from "animbits/hero-blinds";
import { HeroTilesSlider } from "animbits/hero-tiles";
import { HeroDoorsSlider } from "animbits/hero-doors";
import { HeroParallaxSlider } from "animbits/hero-parallax";
import { HeroStackSlider } from "animbits/hero-stack";
import { HeroLiquidSlider } from "animbits/hero-liquid";

import { LogoFilter } from "animbits/logo-filter";
import { ParticleMorph } from "animbits/particle-morph";
import { TextDissolve } from "animbits/text-dissolve";
import { LiquidChrome } from "animbits/liquid-chrome";
import { StackedCards } from "animbits/stacked-cards";
import { SilkBackground } from "animbits/silk-background";
import { HoverPreview } from "animbits/hover-preview";
import { HoloCard } from "animbits/holo-card";
import { RingGallery } from "animbits/ring-gallery";
import { PhysicsTags } from "animbits/physics-tags";
import { DotGlobe } from "animbits/dot-globe";
import { PropertyMap, type Plot } from "animbits/property-map";
import plotData from "@/lib/plots.json";
import { MenuOverlay } from "animbits/menu-overlay";
import { SplitReveal } from "animbits/split-reveal";
import { TextRoll } from "animbits/text-roll";
import { TextScramble } from "animbits/text-scramble";
import { HorizontalScroll } from "animbits/horizontal-scroll";
import { ScrollZoom } from "animbits/scroll-zoom";
import { CurtainFooter } from "animbits/curtain-footer";
import { ImageTrail } from "animbits/image-trail";
import { DragCanvas } from "animbits/drag-canvas";
import { LiquidImage } from "animbits/liquid-image";
import { ProductLoupe } from "animbits/product-loupe";
import { FlashlightReveal } from "animbits/flashlight-reveal";
import { SoundToggle } from "animbits/sound-toggle";
import { Reveal } from "animbits/reveal";
import { ParallaxImage } from "animbits/parallax-image";
import { MagneticButton } from "animbits/magnetic-button";
import { Accordion } from "animbits/accordion";
import { Lightbox } from "animbits/lightbox";
import { MorphTabs } from "animbits/morph-tabs";
import { ThemeToggle } from "animbits/theme-toggle";
import { Toaster, toast } from "animbits/toaster";
import { Countdown } from "animbits/countdown";
import { FlipBook } from "animbits/flip-book";
import { TestimonialSlider } from "animbits/testimonial-slider";
import { StepForm } from "animbits/step-form";
import { CircularText } from "animbits/circular-text";
import { RotatingWords } from "animbits/rotating-words";
import { DrawSVG } from "animbits/draw-svg";
import { StackScroll } from "animbits/stack-scroll";
import { MapView, MapMarker, MapPath, type MapApi, type LatLng } from "animbits/map-view";
import { ContactMap } from "animbits/contact-map";
import { StoreLocator } from "animbits/store-locator";
import { DeliveryZones } from "animbits/delivery-zones";
import { ListingsMap } from "animbits/listings-map";
import { StoryMap } from "animbits/story-map";
import { LiveTracker } from "animbits/live-tracker";
import { projects } from "@/lib/work";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pad2 = (i: number) => String(i + 1).padStart(2, "0");
const pad3 = (i: number) => String(i + 1).padStart(3, "0");
const glazes = [
  { name: "Charcoal", color: "#2C2D30", image: "/glaze/charcoal.webp" },
  { name: "Navy", color: "#1C2B45", image: "/glaze/indigo.webp" },
  { name: "Sage", color: "#6F806F", image: "/glaze/sage.webp" },
  { name: "Stone", color: "#9A9C9F", image: "/glaze/turmeric.webp" },
];
const Hint = ({ children }: { children: ReactNode }) => <p className="pv-hint">{children}</p>;
const Spacer = ({ h = "70vh", children }: { h?: string; children?: ReactNode }) => (
  <div style={{ minHeight: h, display: "grid", placeItems: "center", color: "#666" }}>{children}</div>
);

function PageTransitionPreview() {
  return (
    <div className="pv-center">
      <div className="pv-col">
        <div className="pv-grid3">
          {projects.slice(0, 6).map((p) => (
            <TransitionLink key={p.slug} href={`/preview/page-transition/${p.slug}`} style={{ color: "inherit", textDecoration: "none" }}>
              <Morph as="img" name={`pv-img-${p.slug}`} src={p.image} alt="" className="pv-img" />
              <Morph as="h3" name={`pv-title-${p.slug}`} lang={p.lang} style={{ fontSize: 18, marginTop: 8, width: "fit-content" }}>
                {p.title}
              </Morph>
            </TransitionLink>
          ))}
        </div>
      </div>
      <Hint>Click a project</Hint>
    </div>
  );
}

function ContextCursorPreview() {
  const tiles: [string, string, string?][] = [
    ["View", "#f2b705"],
    ["Drag", "#8fa889"],
    ["Play", "#7b8cff"],
    ["দেখুন", "#ef476f", "#ef476f"],
  ];
  return (
    <div className="pv-center">
      <ContextCursor color="#fff" textColor="#000" />
      <div className="pv-grid2" style={{ width: "min(640px, 100%)" }}>
        {tiles.map(([label, bg, own]) => (
          <a key={label} className="pv-tile" href="#" onClick={(e) => e.preventDefault()} data-cursor={label} data-cursor-color={own} style={{ background: bg }} lang={label === "দেখুন" ? "bn" : undefined}>
            data-cursor=&quot;{label}&quot;
          </a>
        ))}
      </div>
      <Hint>Move your mouse over the tiles</Hint>
    </div>
  );
}

function PreloaderPreview() {
  const [k, setK] = useState(0);
  const [exit, setExit] = useState<"curtain" | "split" | "circle" | "fade">("curtain");
  return (
    <div className="pv-center">
      <Preloader key={k} exit={exit} oncePerSession={false} background="#f2b705" color="#000" label="Your studio" counterClassName="preloader-count" />
      <div className="pv-col">
        <h1 className="pv-title">Page content</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
          {(["curtain", "split", "circle", "fade"] as const).map((e) => (
            <button key={e} className="pv-btn" style={{ background: e === exit ? "#f2b705" : "#262626", color: e === exit ? "#000" : "#fff" }} onClick={() => { setExit(e); setK((x) => x + 1); }}>
              {e}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function SectionMinimapPreview() {
  const secs = [["intro", "Intro", "#0b0b0b"], ["work", "Work", "#f2b705"], ["about", "About", "#fff"], ["shop", "Shop", "#1b2a63"], ["contact", "Contact", "#0b0b0b"]];
  return (
    <>
      <SectionMinimap selector="[data-minimap-label]" labels="active" hideBelow={0} />
      {secs.map(([id, label, bg], i) => (
        <section key={id} id={id} data-minimap-label={label} style={{ minHeight: i === 0 ? "100vh" : "80vh", background: bg, color: bg === "#fff" || bg === "#f2b705" ? "#111" : "#fff", display: "grid", placeItems: "center" }}>
          <h2 className="pv-title">{label}</h2>
        </section>
      ))}
      <Hint>Scroll, or click the rail on the right</Hint>
    </>
  );
}

function ScrollStoryPreview() {
  const steps = [
    ["Listen", "/process/moodboard.webp"],
    ["Draw", "/process/wordmark.webp"],
    ["Make", "/process/packaging.webp"],
    ["Ship", "/process/website.webp"],
  ];
  return (
    <div style={{ padding: "0 5vw" }}>
      <Spacer h="60vh"><h1 className="pv-title">Scroll down</h1></Spacer>
      <ScrollStory transition="clip" top="8vh" mediaHeight="84vh" stepHeight="80vh">
        {steps.map(([t, img], i) => (
          <ScrollStep key={t} media={<img src={img} alt="" style={{ borderRadius: 8 }} />}>
            <p style={{ color: "#f2b705", margin: 0 }}>Step {i + 1}</p>
            <h2 className="pv-title">{t}</h2>
          </ScrollStep>
        ))}
      </ScrollStory>
      <Spacer />
    </div>
  );
}

function FrameScrubPreview() {
  return (
    <>
      <Spacer h="60vh"><h1 className="pv-title">Scroll down</h1></Spacer>
      <FrameScrub src={(i) => `/frames/mug/desktop/${pad3(i)}.webp`} count={40} mobile={{ src: (i) => `/frames/mug/mobile/${pad3(i)}.webp`, count: 40 }} scrollLength="300vh" alt="A slow walk around the Glass Pavilion" />
      <Spacer />
    </>
  );
}

function ScrollTimelinePreview() {
  return (
    <div style={{ padding: "0 6vw" }}>
      <Spacer h="50vh"><h1 className="pv-title">Scroll down</h1></Spacer>
      <ScrollTimeline color="#f2b705" dotFill="#0b0b0b" trackColor="#2a2a2a">
        <Milestone label="2019" title="Two people, one room">A rented room in Dhanmondi.</Milestone>
        <Milestone label="2020" title="Eleven shops online">Lockdown launches.</Milestone>
        <Milestone label="2022" title="First museum">612 saris, scanned.</Milestone>
        <Milestone label="২০২৩" title="বাংলা ম্যাগাজিন">নতুন মাস্টহেড।</Milestone>
        <Milestone label="2026" title="Six people, 48 sites">Still one room.</Milestone>
      </ScrollTimeline>
      <Spacer />
    </div>
  );
}

function ScrollVelocityTextPreview() {
  const big = { fontWeight: 800, fontStretch: "62%", fontSize: "clamp(56px, 11vw, 140px)", lineHeight: 1.05 } as const;
  return (
    <>
      <Spacer h="40vh"><p className="pv-sub">Scroll up and down</p></Spacer>
      <div style={{ background: "#f2b705", color: "#000", padding: "24px 0" }}>
        <ScrollVelocityText separator="✳"><span style={big}>Brand · Websites · Motion</span></ScrollVelocityText>
        <ScrollVelocityText direction={-1} separator="✳"><span lang="bn" style={{ ...big, fontFamily: "var(--bn)", fontStretch: "100%", fontSize: "clamp(40px, 8vw, 104px)" }}>ব্র্যান্ড · ওয়েবসাইট · মোশন</span></ScrollVelocityText>
      </div>
      <Spacer h="120vh" />
    </>
  );
}

function PixelRevealPreview() {
  return (
    <div className="pv-center">
      <div className="pv-grid3">
        {["nodi", "jamdani", "nightbus"].map((n, i) => (
          <PixelReveal key={n} src={`/work/${n}.webp`} alt="" className="pv-img" mode={i === 1 ? "dither" : "pixel"} duration={1400 + i * 200} />
        ))}
      </div>
      <Hint>Reload to replay</Hint>
    </div>
  );
}

function MaskRevealPreview() {
  return (
    <div className="pv-center">
      <div className="pv-grid3">
        <MaskReveal src="/work/padma.webp" alt="" className="pv-img" variant="lines" />
        <MaskReveal src="/work/shapla.webp" alt="" className="pv-img" variant="shapes" />
        <MaskReveal src="/work/sobuj.webp" alt="" className="pv-img" variant="brush" duration={1500} />
      </div>
      <Hint>Reload to replay</Hint>
    </div>
  );
}

function BeforeAfterPreview() {
  return (
    <div className="pv-center">
      <div style={{ width: "min(860px, 100%)" }}>
        <BeforeAfter before="/work/nodi-before.webp" beforeAlt="The empty living room" after="/work/nodi.webp" afterAlt="The same room, furnished" divider="liquid" initial={40} />
      </div>
      <Hint>Drag across the image</Hint>
    </div>
  );
}

function VideoScrubCardPreview() {
  return (
    <div className="pv-center">
      <div className="pv-grid2">
        <VideoScrubCard src="/video/padma-walk.mp4" poster="/video/padma-walk-poster.webp" alt="Walking around the villa" style={{ aspectRatio: "16 / 9", borderRadius: 10 }}>
          <span style={{ position: "absolute", left: 14, bottom: 14, fontWeight: 800 }}>Scrub</span>
        </VideoScrubCard>
        <VideoScrubCard src="/video/field-mug.mp4" poster="/video/field-mug-poster.webp" alt="The villa turning on a model stand" mode="play" style={{ aspectRatio: "16 / 9", borderRadius: 10 }}>
          <span style={{ position: "absolute", left: 14, bottom: 14, fontWeight: 800 }}>Play</span>
        </VideoScrubCard>
      </div>
      <Hint>Hover a card and move sideways</Hint>
    </div>
  );
}

function Product360Preview() {
  return (
    <div className="pv-center">
      <div style={{ width: "min(520px, 100%)", background: "#ebe6de", borderRadius: 12 }}>
        <Product360 src={(i) => `/spin/mug/${pad2(i)}.webp`} count={36} alt="The Glass Pavilion, model view" style={{ aspectRatio: "1" }} />
      </div>
    </div>
  );
}

function FlyToCartPreview() {
  const cart = useRef<HTMLSpanElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [n, setN] = useState(0);
  return (
    <div className="pv-center">
      <div style={{ position: "fixed", top: 20, right: 24 }}>
        <CartBadge ref={cart} count={n} color="#f2b705" textColor="#000" style={{ color: "#fff" }} />
      </div>
      <div className="pv-card" style={{ width: "min(360px, 100%)", display: "grid", gap: 14 }}>
        <img ref={img} src="/glaze/indigo.webp" alt="" style={{ width: "100%", borderRadius: 8, background: "#ebe6de" }} />
        <h3>Kitchen, navy finish</h3>
        <button className="pv-btn" onClick={async () => { if (img.current && cart.current) await flyToCart({ from: img.current, to: cart.current }); setN((x) => x + 1); }}>
          Add to cart
        </button>
      </div>
    </div>
  );
}

function SwatchMorphPreview() {
  return (
    <div className="pv-center">
      <div style={{ width: "min(460px, 100%)" }}>
        <SwatchMorph options={glazes} alt="Kitchen in the chosen cabinet finish" style={{ background: "#ebe6de", borderRadius: 12, color: "#fff" }} />
      </div>
      <Hint>Pick a cabinet finish</Hint>
    </div>
  );
}

function MorphButtonPreview() {
  return (
    <div className="pv-center">
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
        <MorphButton type="button" color="#f2b705" textColor="#000" onClick={() => wait(1200)} successText="Saved">Save changes</MorphButton>
        <MorphButton type="button" color="#fff" textColor="#000" onClick={async () => { await wait(1100); throw new Error("x"); }} errorText="Payment failed">Pay ৳1,200</MorphButton>
        <MorphButton type="button" shape="keep" color="#7b8cff" onClick={() => wait(1000)}>Keep width</MorphButton>
      </div>
      <Hint>Click a button</Hint>
    </div>
  );
}

function AnimatedFieldPreview() {
  return (
    <div className="pv-center">
      <form className="pv-card" style={{ width: "min(420px, 100%)", display: "grid", gap: 14 }} onSubmit={(e) => e.preventDefault()}>
        <AnimatedField name="name" label="Full name" required showValid accent="#f2b705" />
        <AnimatedField name="email" type="email" label="Email" required showValid accent="#f2b705" hint="We'll send a link." />
        <AnimatedField name="city" label="শহর (ঐচ্ছিক)" accent="#f2b705" />
        <button className="pv-btn">Create account</button>
      </form>
    </div>
  );
}

function RollingNumberPreview() {
  const [yearly, setYearly] = useState(false);
  const [bdt, setBdt] = useState(false);
  const usd = yearly ? 19000 : 1900;
  return (
    <div className="pv-center">
      <div className="pv-col">
        <div style={{ display: "flex", gap: 8 }}>
          <button className="pv-btn" onClick={() => setYearly((v) => !v)}>{yearly ? "Yearly" : "Monthly"}</button>
          <button className="pv-btn" style={{ background: "#262626", color: "#fff" }} onClick={() => setBdt((v) => !v)}>{bdt ? "টাকা" : "USD"}</button>
        </div>
        <div style={{ fontWeight: 800, fontStretch: "62%", fontSize: "clamp(64px, 12vw, 140px)" }}>
          {bdt ? (
            <RollingNumber value={usd * 120} locale="bn-BD" format={{ style: "currency", currency: "BDT", maximumFractionDigits: 0 }} lineHeight={1.45} style={{ fontFamily: "var(--bn)", fontStretch: "100%", fontSize: "0.6em" }} />
          ) : (
            <RollingNumber value={usd} format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} lineHeight={1.1} />
          )}
        </div>
      </div>
    </div>
  );
}

function OTPInputPreview() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  return (
    <div className="pv-center">
      <div className="pv-col">
        <p className="pv-sub">Your code is 482913</p>
        <OTPInput value={code} status={status} accent="#f2b705" onChange={(v) => { setCode(v); setStatus("idle"); }} onComplete={(v) => setStatus(v === "482913" ? "success" : "error")} />
      </div>
    </div>
  );
}

function StatChartPreview() {
  return (
    <div className="pv-center">
      <div className="pv-grid3" style={{ alignItems: "end" }}>
        <StatChart value={3.4} suffix="×" label="more online orders" variant="spark" data={[12, 13, 17, 21, 20, 27, 33, 41]} color="#f2b705" style={{ fontSize: 16 }} className="pv-stat" />
        <StatChart value={182} suffix=" KB" label="of a 500 KB budget" variant="ring" max={500} color="#f2b705" className="pv-stat" />
        <StatChart value={41} label="cafés stock the beans" variant="bars" data={[3, 7, 12, 19, 27, 34, 41]} color="#f2b705" className="pv-stat" />
      </div>
      <style>{".pv-stat .ab-stat-num{font-weight:800;font-stretch:62%;font-size:56px}"}</style>
      <Hint>Reload to replay</Hint>
    </div>
  );
}

function RouteMapPreview() {
  return (
    <div className="pv-center">
      <div style={{ width: "min(900px, 100%)" }}>
        <RouteMap
          title="Night bus routes"
          width={1000}
          height={620}
          lineWidth={7}
          map={
            <>
              <rect width="1000" height="620" fill="#111118" />
              <path d="M-20 570 C 200 530 380 620 560 580 S 880 500 1020 540" stroke="#18263d" strokeWidth="52" fill="none" />
              <g stroke="#1f1f27" strokeWidth="8" fill="none"><path d="M150 -10 L190 640" /><path d="M430 -10 L460 640" /><path d="M720 -10 L660 640" /><path d="M-10 190 L1010 150" /><path d="M-10 400 L1010 370" /></g>
            </>
          }
          stops={[
            { id: "u", label: "Uttara", x: 650, y: 60 },
            { id: "m", label: "Mirpur 10", x: 320, y: 170, labelSide: "left" },
            { id: "g", label: "Gulshan", x: 780, y: 250 },
            { id: "f", label: "Farmgate", x: 500, y: 320, labelSide: "left" },
            { id: "d", label: "Dhanmondi", x: 360, y: 430, labelSide: "left" },
            { id: "mo", label: "Motijheel", x: 700, y: 460 },
            { id: "s", label: "সদরঘাট", x: 560, y: 560, labelSide: "bottom" },
          ]}
          routes={[
            { name: "N1", stops: ["u", "g", "f", "d"], color: "#f2b705" },
            { name: "N3", stops: ["m", "f", "mo"], color: "#ef476f" },
            { name: "N7", stops: ["g", "mo", "s"], color: "#3fd0b6", dashed: true },
          ]}
        />
      </div>
    </div>
  );
}

function LogoWallPreview() {
  const names = ["Nodi Coffee", "Riverline", "Bengal Textile", "Shapla", "Dhaka Transit", "সবুজ পাতা", "Meghna Tea", "Kantha & Co", "Lalbagh Press", "Ilish Foods", "Rickshaw Labs", "Sundarban"];
  return (
    <div className="pv-center">
      <div style={{ width: "min(860px, 100%)" }}>
        <LogoWall
          interval={1300}
          cellHeight="110px"
          logos={names.map((n, i) => ({ name: n, node: <span lang={n.startsWith("স") ? "bn" : undefined} style={{ fontSize: 22, fontWeight: [800, 400, 600][i % 3], fontStyle: i % 4 === 1 ? "italic" : "normal", fontStretch: i % 2 ? "70%" : "100%", color: "#eee" }}>{n}</span> }))}
          style={{ background: "#1a1a1a" }}
        />
      </div>
    </div>
  );
}

function ParticleMorphPreview() {
  return (
    <div className="pv-center">
      <div style={{ width: "100%" }}>
        <ParticleMorph words={["animbits", "Design", "Motion"]} colors={["#f2b705", "#ffffff"]} height="60vh" particleCount={14000} fontFamily="'Archivo Variable', sans-serif" fontWeight={800} />
      </div>
      <Hint>Move your mouse through the particles</Hint>
    </div>
  );
}

function TextDissolvePreview() {
  return (
    <div className="pv-center">
      <h1 className="pv-title" style={{ fontSize: "clamp(56px, 12vw, 160px)" }}>
        <TextDissolve text="Burn after reading" trigger="loop" glowColor="#f2b705" emberColor="#c2410c" />
      </h1>
    </div>
  );
}

function LiquidChromePreview() {
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <LiquidChrome tint="#f2b705" background="#0b0b0b" />
    </div>
  );
}

function StackedCardsPreview() {
  return (
    <div className="pv-center">
      <StackedCards width={300} height={380} label="Project covers">
        {["nodi", "jamdani", "nightbus", "shapla", "sobuj", "padma"].map((c) => (
          <img key={c} src={`/work/${c}.webp`} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 12 }} />
        ))}
      </StackedCards>
      <Hint>Drag or swipe the top card</Hint>
    </div>
  );
}

function SilkBackgroundPreview() {
  return (
    <div style={{ position: "relative", minHeight: "100vh", display: "grid", placeItems: "center", overflow: "hidden" }}>
      <SilkBackground />
      <div style={{ position: "relative", textAlign: "center", padding: 24 }}>
        <h1 className="pv-title">Woven in Tangail</h1>
        <p className="pv-sub" style={{ color: "#e9dcb8", marginTop: 14 }}>Handloom saris since 1962</p>
      </div>
      <Hint>Move your mouse across the cloth</Hint>
    </div>
  );
}

function HoverPreviewPreview() {
  const rows = [
    { name: "The Glass Pavilion", kind: "Villa", src: "/work/padma.webp" },
    { name: "Pavilion walk-through", kind: "Film", src: "/video/padma-walk.mp4", label: "Film" },
    { name: "Meghna Heights", kind: "Apartments", src: "/work/nightbus.webp" },
    { name: "Banani Townhouses", kind: "Townhouses", src: "/work/shapla.webp" },
    { name: "নদীর ধারে বাড়ি", kind: "Interiors", src: "/work/sobuj.webp" },
  ];
  return (
    <div className="pv-center">
      <HoverPreview style={{ width: "min(860px, 100%)" }} width={300}>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {rows.map((r) => (
            <li key={r.name} style={{ borderTop: "1px solid #262626" }}>
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                data-preview={r.src}
                data-preview-label={r.label}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16, padding: "18px 4px", color: "inherit", textDecoration: "none" }}
              >
                <span style={{ fontWeight: 800, fontStretch: "70%", fontSize: "clamp(32px, 5vw, 56px)", lineHeight: 1 }}>{r.name}</span>
                <span style={{ color: "#9a9a9a" }}>{r.kind}</span>
              </a>
            </li>
          ))}
        </ul>
      </HoverPreview>
      <Hint>Hover the project names</Hint>
    </div>
  );
}

function HoloCardPreview() {
  const face = { height: "100%", display: "grid", gridTemplateRows: "1fr auto", color: "#fff" } as const;
  return (
    <div className="pv-center">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 40, justifyContent: "center" }}>
        <HoloCard foil="gold" pattern="lines" style={{ width: 260, height: 380 }}>
          <div style={{ ...face, background: "#15120a" }}>
            <img src="/work/jamdani.webp" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ padding: 18 }}>
              <p style={{ margin: 0, color: "#f2b705", fontSize: 12, fontWeight: 700 }}>Member since 2019</p>
              <h3 data-depth="18" style={{ margin: "6px 0 0", fontSize: 26, fontWeight: 800, fontStretch: "70%" }}>Rahim Uddin</h3>
              <p style={{ margin: "4px 0 0", color: "#bdb5a0", fontSize: 13 }}>Jamdani Archive · No. 0482</p>
            </div>
          </div>
        </HoloCard>
        <HoloCard foil="rainbow" pattern="waves" style={{ width: 260, height: 380 }}>
          <div style={{ ...face, background: "#0f1320" }}>
            <img src="/work/nightbus.webp" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            <div style={{ padding: 18 }}>
              <p style={{ margin: 0, color: "#8fb3ff", fontSize: 12, fontWeight: 700 }}>Seat 14B · Row 3</p>
              <h3 data-depth="18" style={{ margin: "6px 0 0", fontSize: 26, fontWeight: 800, fontStretch: "70%" }}>Night Bus Live</h3>
              <p style={{ margin: "4px 0 0", color: "#a9b1c7", fontSize: 13 }}>Bashundhara · 12 Feb, 8 pm</p>
            </div>
          </div>
        </HoloCard>
      </div>
      <Hint>Move over a card, or tilt your phone</Hint>
    </div>
  );
}

function RingGalleryPreview() {
  const items = [
    { src: "/work/nodi.webp", alt: "A furnished living room", caption: "Living room" },
    { src: "/work/padma.webp", alt: "The Glass Pavilion from the garden", caption: "The Glass Pavilion" },
    { src: "/work/jamdani.webp", alt: "A dark kitchen with a long island", caption: "Kitchen" },
    { src: "/process/moodboard.webp", alt: "Mood board", caption: "Mood board" },
    { src: "/work/nightbus.webp", alt: "Meghna Heights at night", caption: "Meghna Heights at night" },
    { src: "/work/shapla.webp", alt: "A row of brick and white townhouses", caption: "Banani Townhouses" },
    { src: "/process/packaging.webp", alt: "Packaging tests", caption: "Packaging" },
    { src: "/work/sobuj.webp", alt: "A calm bedroom with garden views", caption: "Bedroom" },
    { src: "/process/wordmark.webp", alt: "Wordmark sketches", caption: "Wordmark" },
  ];
  return (
    <div className="pv-center">
      <RingGallery items={items} cardWidth={230} style={{ width: "100%" }} label="Studio work" />
      <Hint>Drag or swipe to spin, click a card</Hint>
    </div>
  );
}

function PhysicsTagsPreview() {
  const tags = [
    "Branding", "Packaging", { label: "Websites", color: "#ffffff" }, "Motion", { label: "ব্র্যান্ড", color: "#8fb39a" },
    { label: "Next.js", color: "#ffffff" }, "Type design", { label: "Illustration", color: "#7c9cff" }, "Art direction",
    { label: "ওয়েবসাইট", color: "#ff8fa3" }, "UX writing", { label: "3D", color: "#7c9cff" }, "Photography",
    { label: "Shopify", color: "#8fb39a" }, "Strategy", { label: "Signage", color: "#ffffff" }, { label: "মোশন", color: "#ff8fa3" },
    "Copywriting", { label: "Bangla type", color: "#ffffff" }, "Social",
  ];
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ width: "min(880px, 100%)" }}>
        <h2 className="pv-title" style={{ fontSize: "clamp(36px, 6vw, 64px)" }}>What we do</h2>
        <PhysicsTags
          tags={tags}
          height={380}
          trigger="mount"
          tagClassName="pv-tag"
          style={{ width: "100%", background: "#141414", borderRadius: 16, border: "1px solid #262626" }}
          label="Services"
        />
      </div>
      <Hint>Grab a tag and throw it</Hint>
      <style>{`.pv-tag{font-size:clamp(15px,2.2vw,22px)}`}</style>
    </div>
  );
}

const offices: { name: string; at: [number, number]; note: string }[] = [
  { name: "Dhaka", at: [23.81, 90.41], note: "Studio" },
  { name: "Dubai", at: [25.2, 55.27], note: "12 clients" },
  { name: "London", at: [51.5, -0.12], note: "8 clients" },
  { name: "Toronto", at: [43.65, -79.38], note: "5 clients" },
  { name: "Singapore", at: [1.35, 103.82], note: "6 clients" },
  { name: "Sydney", at: [-33.87, 151.21], note: "3 clients" },
];

function DotGlobePreview() {
  const [focus, setFocus] = useState<[number, number] | null>(null);
  return (
    <div className="pv-center">
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 220px", gap: 24, alignItems: "center", width: "min(900px, 100%)" }} className="pv-globe">
        <DotGlobe
          focus={focus}
          markers={offices.map((o) => ({ lat: o.at[0], lng: o.at[1], label: o.name }))}
          arcs={offices.slice(1).map((o) => ({ from: offices[0].at, to: o.at }))}
          style={{ maxWidth: 560, margin: "0 auto", color: "#f2f2f2" }}
          label="Where our clients are"
        />
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }} onMouseLeave={() => setFocus(null)}>
          {offices.map((o) => (
            <li key={o.name}>
              <button
                type="button"
                onMouseEnter={() => setFocus(o.at)}
                onFocus={() => setFocus(o.at)}
                onBlur={() => setFocus(null)}
                style={{ all: "unset", cursor: "pointer", display: "flex", justifyContent: "space-between", width: "100%", padding: "10px 0", borderTop: "1px solid #262626" }}
              >
                <b style={{ fontSize: 18 }}>{o.name}</b>
                <span style={{ color: "#9a9a9a" }}>{o.note}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <Hint>Drag the globe, or hover a city</Hint>
      <style>{`@media (max-width: 640px){.pv-globe{grid-template-columns:1fr!important}}`}</style>
    </div>
  );
}

function PropertyMapPreview() {
  const plots = (plotData as Plot[]).map((p) => ({ ...p, href: "#" }));
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "24px 16px" }}>
      <div style={{ width: "min(1100px, 100%)", margin: "0 auto" }}>
        <PropertyMap
          src="/estate/plan.svg"
          alt="Site plan of Shapla Garden City: four blocks of plots, a park, a lake, a mosque and a school"
          width={1600}
          height={1000}
          plots={plots}
          pins={[
            { id: "office", x: 25, y: 430, label: "Sales office", color: "#f2b705", image: "/work/padma.webp", details: ["Open every day, 10 am to 8 pm", "Free site visits on Fridays"], href: "#" },
            { id: "model", x: 1365, y: 300, label: "Model house", image: "/work/nodi.webp", details: ["5 katha, 3 storeys", "Open to visit"] },
            { id: "lake", x: 1300, y: 700, label: "Lakeside walk" },
          ]}
          viewHeight="min(78vh, 640px)"
          label="Shapla Garden City plots"
        />
      </div>
      <Hint>Click a plot · drag to move · ⌘/Ctrl + scroll to zoom</Hint>
    </div>
  );
}

function MenuOverlayPreview() {
  const [shape, setShape] = useState<"circle" | "panels">("circle");
  const items = [
    { label: "Work", href: "#work", image: "/work/jamdani.webp", meta: "06" },
    { label: "Studio", href: "#studio", image: "/process/moodboard.webp" },
    { label: "Process", href: "#process", image: "/process/packaging.webp" },
    { label: "Shop", href: "#shop", image: "/work/nodi.webp", meta: "New" },
    { label: "যোগাযোগ", href: "#contact", image: "/work/sobuj.webp" },
  ];
  return (
    <div style={{ minHeight: "100vh" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px clamp(20px, 4vw, 48px)" }}>
        <b style={{ fontSize: 22, fontWeight: 800 }}>Oxbow</b>
        <MenuOverlay
          key={shape}
          items={items}
          shape={shape}
          color="#f2b705"
          textColor="#111"
          footer={
            <>
              <span>House 12, Road 4, Dhanmondi, Dhaka</span>
              <span>hello@oxbow.studio · +880 1700 000000</span>
            </>
          }
          onNavigate={() => true}
        />
      </header>
      <div className="pv-center" style={{ minHeight: "calc(100vh - 90px)" }}>
        <div className="pv-col">
          <h1 className="pv-title">Open the menu</h1>
          <div style={{ display: "flex", gap: 8 }}>
            {(["circle", "panels"] as const).map((sh) => (
              <button key={sh} className="pv-btn" style={shape === sh ? undefined : { background: "#262626", color: "#f2f2f2" }} onClick={() => setShape(sh)}>
                {sh === "circle" ? "Circle" : "Panels"}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Hint>Click Menu, top right</Hint>
    </div>
  );
}

function SplitRevealPreview() {
  const [run, setRun] = useState(0);
  return (
    <div className="pv-center">
      <div key={run} style={{ width: "min(900px, 100%)", display: "grid", gap: 40 }}>
        <SplitReveal as="h2" by="line" className="pv-title" trigger="mount">
          We design brands and websites for people who make real things.
        </SplitReveal>
        <SplitReveal as="p" by="word" delay={500} trigger="mount" style={{ fontSize: 22, color: "#bdbdbd", margin: 0 }}>
          ঢাকার একটি ছোট স্টুডিও, যারা ক্ষুদ্র ব্যবসার জন্য পরিচয় আর ওয়েবসাইট তৈরি করে।
        </SplitReveal>
        <SplitReveal as="p" by="char" delay={900} trigger="mount" rotate={8} style={{ fontSize: 40, fontWeight: 800, margin: 0, color: "#f2b705" }}>
          Since 2019
        </SplitReveal>
      </div>
      <button className="pv-btn" style={{ position: "fixed", right: 20, top: 20 }} onClick={() => setRun((r) => r + 1)}>Replay</button>
      <Hint>Lines, words or letters rise from a mask</Hint>
    </div>
  );
}

function TextRollPreview() {
  const nav = ["Work", "Studio", "Process", "Journal", "যোগাযোগ"];
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ gap: 36 }}>
        <nav style={{ display: "flex", flexWrap: "wrap", gap: "12px 32px", justifyContent: "center" }}>
          {nav.map((n) => (
            <TextRoll key={n} as="a" href="#" onClick={(e: React.MouseEvent) => e.preventDefault()} style={{ fontSize: 28, fontWeight: 700, color: "inherit", textDecoration: "none" }}>
              {n}
            </TextRoll>
          ))}
        </nav>
        <a href="#" onClick={(e) => e.preventDefault()} className="pv-btn" style={{ textDecoration: "none", fontSize: 18 }}>
          <TextRoll hoverOn="parent">Start a project</TextRoll>
        </a>
        <TextRoll style={{ fontSize: "clamp(48px, 9vw, 110px)", fontWeight: 800, fontStretch: "62%" }} hoverColor="#f2b705" stagger={35} duration={600}>
          ক্ষুধার্ত শিল্প
        </TextRoll>
      </div>
      <Hint>Hover the words</Hint>
    </div>
  );
}

function TextScramblePreview() {
  const labels = ["Loading", "Uploading files", "Almost there", "Done"];
  const [i, setI] = useState(0);
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ gap: 28 }}>
        <TextScramble as="h2" text="Brand, web and motion" className="pv-title" trigger="mount" duration={1400} scrambleClassName="pv-dim" />
        <TextScramble as="p" text="ব্র্যান্ড · ওয়েবসাইট · মোশন" trigger="mount" duration={1600} scrambleClassName="pv-dim" style={{ fontSize: 32, fontWeight: 700, margin: 0 }} />
        <TextScramble as="p" text="১,৪৫০ টাকা" trigger="hover" duration={800} style={{ fontSize: 28, margin: 0, color: "#f2b705" }} />
        <button className="pv-btn" onClick={() => setI((k) => (k + 1) % labels.length)} style={{ minWidth: 220 }}>
          <TextScramble text={labels[i]} trigger="change" duration={600} />
        </button>
      </div>
      <Hint>Hover the price, click the button</Hint>
      <style>{`.pv-dim{color:#f2b705;opacity:.7}`}</style>
    </div>
  );
}

function HorizontalScrollPreview() {
  const steps = [
    { t: "Listen", d: "Two days with the founders, the shop floor and the customers.", img: "/process/moodboard.webp" },
    { t: "Name", d: "A word that works in Bangla and English, on a sign and in a URL.", img: "/process/wordmark.webp" },
    { t: "Make", d: "Packaging, signs and the website, tested in the shop before launch.", img: "/process/packaging.webp" },
    { t: "Build", d: "A fast site the team can edit, with Bangla that renders properly.", img: "/process/website.webp" },
    { t: "Ship", d: "Launch day at the shop, then a month of fixes and small wins.", img: "/work/nodi.webp" },
  ];
  return (
    <div>
      <Spacer h="60vh"><h2 className="pv-title">How we work</h2></Spacer>
      <HorizontalScroll gap="28px" progressColor="#f2b705" label="Our process">
        {steps.map((s, i) => (
          <article key={s.t} tabIndex={0} style={{ width: "min(440px, 78vw)", outlineOffset: 6 }}>
            <img src={s.img} alt="" style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 10, display: "block" }} />
            <p style={{ color: "#f2b705", fontWeight: 700, margin: "18px 0 4px" }}>Step {i + 1}</p>
            <h3 style={{ fontSize: 40, fontWeight: 800, fontStretch: "70%", margin: 0 }}>{s.t}</h3>
            <p style={{ color: "#a3a3a3", margin: "8px 0 0", lineHeight: 1.5 }}>{s.d}</p>
          </article>
        ))}
      </HorizontalScroll>
      <Spacer h="70vh"><p className="pv-sub">That&apos;s it.</p></Spacer>
      <Hint>Scroll down: the row moves sideways</Hint>
    </div>
  );
}

function ScrollZoomPreview() {
  return (
    <div>
      <Spacer h="45vh"><p className="pv-sub">Scroll down</p></Spacer>
      <ScrollZoom
        src="/video/padma-walk.mp4"
        poster="/video/padma-walk-poster.webp"
        alt="Walking along the riverfront pavilion at dusk"
        words={["Padma", "Riverfront"]}
        wordsClassName="pv-zoom-words"
      >
        <div style={{ textAlign: "center", padding: 24, textShadow: "0 2px 24px rgba(0,0,0,.5)" }}>
          <h2 className="pv-title">A promenade for 40,000 people</h2>
          <a href="#" className="pv-btn" style={{ display: "inline-block", marginTop: 20, textDecoration: "none" }}>See the project</a>
        </div>
      </ScrollZoom>
      <Spacer h="60vh"><p className="pv-sub">The end</p></Spacer>
      <Hint>Scroll down</Hint>
      <style>{`.pv-zoom-words{font-weight:800;font-stretch:62%;font-size:clamp(40px,8vw,120px);line-height:1;color:#f2f2f2}`}</style>
    </div>
  );
}

function CurtainFooterPreview() {
  const section = { background: "#efebe2", color: "#111", padding: "12vh clamp(20px,5vw,64px)" } as const;
  return (
    <div>
      <section style={{ ...section, minHeight: "80vh", display: "grid", alignContent: "center" }}>
        <h2 className="pv-title">Scroll to the end</h2>
        <p style={{ fontSize: 20, maxWidth: 520 }}>The page lifts away like a curtain and uncovers the footer waiting underneath.</p>
      </section>
      <section style={{ ...section, background: "#e5dfd2", minHeight: "70vh" }}>
        <div className="pv-grid3">
          {["nodi", "jamdani", "nightbus"].map((n) => <img key={n} src={`/work/${n}.webp`} alt="" className="pv-img" />)}
        </div>
      </section>
      <CurtainFooter background="#f2b705" style={{ color: "#111" }}>
        <div style={{ padding: "64px clamp(20px,5vw,64px) 32px", minHeight: "70vh", display: "grid", alignContent: "space-between", boxSizing: "border-box" }}>
          <h2 style={{ fontSize: "clamp(48px, 10vw, 150px)", fontWeight: 800, fontStretch: "62%", lineHeight: 0.9, margin: 0 }}>Let&apos;s make<br />something real.</h2>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 16, fontWeight: 600 }}>
            <a href="#" style={{ color: "inherit" }}>hello@oxbow.studio</a>
            <span>House 12, Road 4, Dhanmondi, Dhaka</span>
            <span>© 2026 Oxbow</span>
          </div>
        </div>
      </CurtainFooter>
      <Hint>Scroll to the bottom</Hint>
    </div>
  );
}

const allPics = ["/work/nodi.webp", "/work/jamdani.webp", "/work/nightbus.webp", "/work/padma.webp", "/work/shapla.webp", "/work/sobuj.webp", "/process/moodboard.webp", "/process/packaging.webp", "/process/wordmark.webp", "/process/website.webp"];

function ImageTrailPreview() {
  return (
    <ImageTrail images={allPics} style={{ minHeight: "100vh", display: "grid", placeItems: "center" }} size={200}>
      <div style={{ textAlign: "center", padding: 24 }}>
        <h1 className="pv-title" style={{ fontSize: "clamp(56px, 11vw, 150px)" }}>Oxbow studio</h1>
        <p className="pv-sub">Move your mouse around</p>
      </div>
    </ImageTrail>
  );
}

function DragCanvasPreview() {
  const items = projects.map((p) => ({ src: p.image, alt: p.title, title: p.title, href: "#" }))
    .concat([
      { src: "/process/moodboard.webp", alt: "Mood board", title: "Mood board", href: "#" },
      { src: "/process/packaging.webp", alt: "Packaging", title: "Packaging", href: "#" },
      { src: "/process/wordmark.webp", alt: "Wordmark", title: "Wordmark", href: "#" },
      { src: "/process/website.webp", alt: "Website", title: "Website", href: "#" },
    ]);
  return (
    <div style={{ position: "relative" }}>
      <DragCanvas items={items} tileWidth={240} style={{ height: "100vh" }} onSelect={() => true} />
      <Hint>Drag in any direction</Hint>
    </div>
  );
}

function LiquidImagePreview() {
  return (
    <div className="pv-center">
      <div className="pv-grid2">
        <LiquidImage src="/work/jamdani.webp" alt="A dark kitchen with a long island" style={{ aspectRatio: "4 / 3" }} rounded={10} />
        <LiquidImage src="/work/nightbus.webp" alt="Meghna Heights at night" style={{ aspectRatio: "4 / 3" }} rounded={10} rgbSplit={1} strength={1} />
      </div>
      <Hint>Move your mouse across the pictures</Hint>
    </div>
  );
}

function ProductLoupePreview() {
  return (
    <div className="pv-center">
      <div style={{ display: "flex", flexWrap: "wrap", gap: 40, justifyContent: "center", alignItems: "center" }}>
        <ProductLoupe src="/glaze/turmeric.webp" zoomSrc="/glaze/turmeric.webp" alt="Kitchen with stone-grey cabinets" style={{ width: "min(420px, 86vw)", aspectRatio: "1" }} zoom={2.6} />
        <div style={{ maxWidth: 300 }}>
          <p style={{ color: "#93c5fd", fontWeight: 700, margin: 0 }}>Kitchen finishes</p>
          <h2 style={{ fontSize: 40, fontWeight: 800, fontStretch: "70%", margin: "4px 0 8px" }}>Stone grey</h2>
          <p style={{ color: "#a3a3a3", margin: 0, lineHeight: 1.5 }}>Matte lacquer fronts with quartz tops. Hover the photo to see the details.</p>
          <p style={{ fontSize: 24, fontWeight: 800, margin: "16px 0 0" }}>৳1,450</p>
        </div>
      </div>
      <Hint>Hover the photo · on phones, tap it</Hint>
    </div>
  );
}

function FlashlightRevealPreview() {
  return (
    <div className="pv-center">
      <FlashlightReveal
        style={{ width: "min(960px, 100%)", aspectRatio: "16 / 9", borderRadius: 14 }}
        size={170}
        reveal={<img src="/work/padma.webp" alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
        revealLabel="Underneath: the riverfront pavilion lit at dusk."
      >
        <div style={{ aspectRatio: "16 / 9", background: "#111", display: "grid", placeItems: "center", textAlign: "center", padding: 24 }}>
          <div>
            <h2 className="pv-title" style={{ color: "#2a2a2a" }}>Lights out</h2>
            <p style={{ color: "#3a3a3a", margin: "10px 0 0" }}>Find what we built after dark</p>
          </div>
        </div>
      </FlashlightReveal>
      <Hint>Move your mouse over the dark</Hint>
    </div>
  );
}

function SoundTogglePreview() {
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ gap: 28 }}>
        <h2 className="pv-title">Studio sounds</h2>
        <SoundToggle src="/audio/ambient.m4a" color="#f2b705" style={{ fontSize: 18, fontWeight: 700 }} remember={false} />
        <SoundToggle src="/audio/ambient.m4a" onLabel="" offLabel="" bars={5} label="Background music" remember={false} style={{ transform: "scale(2)" }} />
      </div>
      <Hint>Click to play an ambient loop</Hint>
    </div>
  );
}

function RevealPreview() {
  const [run, setRun] = useState(0);
  return (
    <div className="pv-center">
      <div key={run} style={{ width: "min(960px, 100%)", display: "grid", gap: 36 }}>
        <Reveal as="h2" className="pv-title">Selected work</Reveal>
        <Reveal stagger={110} className="pv-grid3">
          {["nodi", "jamdani", "nightbus", "padma", "shapla", "sobuj"].map((n) => <img key={n} src={`/work/${n}.webp`} alt="" className="pv-img" />)}
        </Reveal>
        <Reveal effect="blur" delay={600}><p className="pv-sub">Six projects, two years, one small studio in Dhaka.</p></Reveal>
      </div>
      <button className="pv-btn" style={{ position: "fixed", right: 20, top: 20 }} onClick={() => setRun((r) => r + 1)}>Replay</button>
    </div>
  );
}

function ParallaxImagePreview() {
  return (
    <div style={{ padding: "0 clamp(16px, 5vw, 64px)" }}>
      <Spacer h="50vh"><p className="pv-sub">Scroll down</p></Spacer>
      <div style={{ display: "grid", gap: 24, maxWidth: 1100, margin: "0 auto" }}>
        <ParallaxImage src="/work/padma.webp" alt="The Glass Pavilion from the garden" style={{ aspectRatio: "21 / 9" }} speed={0.2} radius={12} />
        <div className="pv-grid2">
          <ParallaxImage src="/work/jamdani.webp" alt="A dark kitchen with a long island" style={{ aspectRatio: "4 / 5" }} speed={0.15} radius={12} zoom />
          <ParallaxImage src="/process/packaging.webp" alt="Packaging tests" style={{ aspectRatio: "4 / 5", marginTop: 80 }} speed={-0.12} radius={12} />
        </div>
      </div>
      <Spacer h="60vh" />
      <Hint>Scroll: pictures drift inside their frames</Hint>
    </div>
  );
}

function MagneticButtonPreview() {
  const icon = (d: string) => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ gap: 48 }}>
        <MagneticButton className="pv-btn" style={{ padding: "22px 40px", fontSize: 20 }}>Start a project</MagneticButton>
        <MagneticButton as="a" href="#" strength={0.5} innerStrength={0.35} style={{ width: 150, height: 150, borderRadius: "50%", background: "#f2f2f2", color: "#111", display: "grid", placeItems: "center", fontWeight: 800, textDecoration: "none", fontSize: 18 }}>
          যোগাযোগ
        </MagneticButton>
        <div style={{ display: "flex", gap: 20 }}>
          {["M4 4h16v16H4z M4 8l8 5 8-5", "M22 4l-10 10M22 4l-7 18-3-8-8-3z", "M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-4 0v7h-4v-7a6 6 0 016-6z M2 9h4v12H2z"].map((d, i) => (
            <MagneticButton key={i} aria-label={["Email", "Send", "LinkedIn"][i]} strength={0.45} area={30} style={{ width: 56, height: 56, borderRadius: "50%", border: "1px solid #333", background: "none", color: "#f2f2f2", display: "grid", placeItems: "center", cursor: "pointer" }}>
              {icon(d)}
            </MagneticButton>
          ))}
        </div>
      </div>
      <Hint>Bring the cursor close to a button</Hint>
    </div>
  );
}

function AccordionPreview() {
  const items = [
    { title: "How long does a website take?", content: <p style={{ margin: 0, color: "#a3a3a3", lineHeight: 1.6 }}>Most sites take six to ten weeks: two for the design direction, three to five to build, and a week of testing with your team before launch.</p> },
    { title: "Do you work with Bangla content?", content: <p style={{ margin: 0, color: "#a3a3a3", lineHeight: 1.6 }}>Yes. We set Bangla type properly, test conjuncts on every component, and can write copy in both languages.</p> },
    { title: "কত খরচ হবে?", content: <p style={{ margin: 0, color: "#a3a3a3", lineHeight: 1.6 }}>ছোট ব্যবসার ওয়েবসাইট শুরু হয় ১,৫০,০০০ টাকা থেকে। প্রথম মিটিংয়ের পর আমরা নির্দিষ্ট দাম জানাই।</p> },
    { title: "Can my team edit the site after launch?", content: <p style={{ margin: 0, color: "#a3a3a3", lineHeight: 1.6 }}>Yes. You get a simple editor for pages, products and blog posts, and an hour of training.</p> },
  ];
  return (
    <div className="pv-center">
      <div style={{ width: "min(760px, 100%)" }}>
        <h2 className="pv-title" style={{ marginBottom: 28 }}>Questions</h2>
        <Accordion items={items} single defaultOpen={[0]} titleClassName="pv-acc-q" />
      </div>
      <style>{`.pv-acc-q{font-size:clamp(18px,2.4vw,24px)}`}</style>
    </div>
  );
}

function LightboxPreview() {
  const images = [
    { src: "/work/nodi.webp", alt: "A furnished living room", caption: "The Glass Pavilion: living room" },
    { src: "/work/padma.webp", alt: "The Glass Pavilion from the garden", caption: "The Glass Pavilion" },
    { src: "/work/jamdani.webp", alt: "A dark kitchen with a long island", caption: "Kitchen" },
    { src: "/process/packaging.webp", alt: "Packaging tests", caption: "Packaging tests" },
    { src: "/work/nightbus.webp", alt: "Meghna Heights at night", caption: "Meghna Heights at night" },
    { src: "/work/sobuj.webp", alt: "A calm bedroom with garden views", caption: "Bedroom" },
    { src: "/process/moodboard.webp", alt: "Mood board", caption: "Mood board, week 1" },
    { src: "/work/shapla.webp", alt: "Shapla Health app", caption: "Banani Townhouses" },
  ];
  return (
    <div className="pv-center">
      <div style={{ width: "min(960px, 100%)" }}>
        <Lightbox images={images} labels={{ of: "/" }} />
      </div>
      <Hint>Click a picture · swipe or arrow keys · swipe down to close</Hint>
    </div>
  );
}

function MorphTabsPreview() {
  const card = (title: string, price: string, items: string[]) => (
    <div style={{ padding: "28px 4px 4px" }}>
      <h3 style={{ fontSize: 32, fontWeight: 800, fontStretch: "70%", margin: 0 }}>{title}</h3>
      <p style={{ fontSize: 22, fontWeight: 700, color: "#f2b705", margin: "6px 0 14px" }}>{price}</p>
      <ul style={{ margin: 0, paddingLeft: 18, color: "#bdbdbd", lineHeight: 1.8 }}>{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </div>
  );
  const tabs = [
    { label: "Branding", content: card("Brand identity", "from ৳1,20,000", ["Name check and logo", "Colors and type", "Packaging or signage", "Brand guide"]) },
    { label: "Websites", content: card("Website", "from ৳1,50,000", ["Design in Bangla and English", "Shop or booking", "Your team can edit it", "Fast on slow phones", "Launch support for a month"]) },
    { label: "Motion", content: card("Motion", "from ৳60,000", ["Logo animation", "Social videos"]) },
    { label: "সব একসাথে", content: card("Everything", "from ৳2,90,000", ["Brand, website and motion", "One team, one timeline"]) },
  ];
  return (
    <div className="pv-center">
      <div style={{ width: "min(560px, 100%)" }}>
        <MorphTabs tabs={tabs} indicatorColor="#f2b705" activeTextColor="#111" listClassName="pv-tabs" label="Services" />
        <div style={{ height: 40 }} />
        <MorphTabs tabs={tabs.slice(0, 3)} variant="underline" indicatorColor="#f2b705" label="Services (underline)" />
      </div>
      <style>{`.pv-tabs{background:#1a1a1a;border-radius:999px;padding:4px}`}</style>
    </div>
  );
}

function ThemeTogglePreview() {
  return (
    <div className="pv-themed">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "18px clamp(20px,4vw,48px)" }}>
        <b style={{ fontSize: 22, fontWeight: 800 }}>Oxbow</b>
        <ThemeToggle storageKey="animbits-demo-theme" />
      </header>
      <div className="pv-center" style={{ minHeight: "calc(100vh - 80px)" }}>
        <div className="pv-col" style={{ gap: 20 }}>
          <h1 className="pv-title">Day and night</h1>
          <p style={{ margin: 0, opacity: 0.7 }}>Click the sun, top right.</p>
          <div className="pv-grid3" style={{ width: "min(720px, 100%)" }}>
            {["nodi", "jamdani", "nightbus"].map((n) => <img key={n} src={`/work/${n}.webp`} alt="" className="pv-img" />)}
          </div>
        </div>
      </div>
      <style>{`body:has(.pv-themed){background:var(--th-bg)}
html{--th-bg:#0b0b0b;--th-fg:#f2f2f2}
html[data-theme=light]{--th-bg:#f4f1ea;--th-fg:#111}
.pv-themed{background:var(--th-bg);color:var(--th-fg);min-height:100vh}`}</style>
    </div>
  );
}

function ToasterPreview() {
  const order = () => {
    const id = toast.loading("Placing your order…");
    setTimeout(() => toast.success("Order placed", { id, description: "We'll text you when it ships.", duration: 4000 }), 1400);
  };
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ gap: 14 }}>
        <h2 className="pv-title">Notifications</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center" }}>
          <button className="pv-btn" onClick={() => toast("Saved")}>Save</button>
          <button className="pv-btn" onClick={order}>Place order</button>
          <button className="pv-btn" onClick={() => toast("Photo deleted", { action: { label: "Undo", onClick: () => toast.info("Photo restored") } })}>Delete</button>
          <button className="pv-btn" onClick={() => toast.error("Payment failed", { description: "bKash didn't respond. Try again." })}>Fail</button>
          <button className="pv-btn" onClick={() => toast.success("কার্টে যোগ হয়েছে", { description: "ফিল্ড মগ, হলুদ" })}>বাংলা</button>
        </div>
        <p className="pv-sub">Hover the stack to spread it; swipe a toast to dismiss</p>
      </div>
      <Toaster />
    </div>
  );
}

function CountdownPreview() {
  const [to] = useState(() => Date.now() + ((2 * 24 + 5) * 3600 + 14 * 60 + 9) * 1000);
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ gap: 40 }}>
        <div className="pv-col" style={{ gap: 14 }}>
          <p style={{ margin: 0, color: "#f2b705", fontWeight: 700 }}>11.11 sale starts in</p>
          <Countdown to={to} cardColor="#1c1c1c" />
        </div>
        <div className="pv-col" style={{ gap: 14 }}>
          <p style={{ margin: 0, color: "#bdbdbd", fontWeight: 700 }}>অফার শেষ হতে বাকি</p>
          <Countdown to={to - 2 * 86400000 + 3600000} units={["hours", "minutes", "seconds"]} digits="bn" labels={{ hours: "ঘণ্টা", minutes: "মিনিট", seconds: "সেকেন্ড" }} cardColor="#f2b705" textColor="#111" />
        </div>
      </div>
    </div>
  );
}

function FlipBookPreview() {
  const pageStyle = { height: "100%", padding: "8% 9%", boxSizing: "border-box", color: "#2b2418", display: "flex", flexDirection: "column" } as const;
  const dish = (name: string, desc: string, price: string) => (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "10px 0", borderBottom: "1px solid rgba(43,36,24,.15)" }}>
      <div><b style={{ fontSize: "clamp(12px,1.5vw,17px)" }}>{name}</b><div style={{ fontSize: "clamp(10px,1.1vw,13px)", opacity: 0.7 }}>{desc}</div></div>
      <b style={{ fontSize: "clamp(12px,1.5vw,17px)" }}>{price}</b>
    </div>
  );
  const pic = (src: string) => <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />;
  return (
    <div className="pv-center">
      <div style={{ width: "min(900px, 100%)" }}>
        <FlipBook pageRatio={0.72} label="Nodi Café menu">
          <div style={{ ...pageStyle, background: "#1a1510", color: "#f2b705", justifyContent: "space-between" }}>
            <small style={{ fontWeight: 700 }}>Dhanmondi 27</small>
            <div><h2 style={{ fontSize: "clamp(32px,6vw,72px)", fontWeight: 800, fontStretch: "62%", lineHeight: 0.9, margin: 0 }}>Nodi Café<br />Menu</h2><p style={{ color: "#d8cfbf" }}>Coffee, tea and small plates</p></div>
            <small style={{ color: "#d8cfbf" }}>Drag the page corner, or click →</small>
          </div>
          {pic("/work/nodi.webp")}
          <div style={pageStyle}><h3 style={{ fontSize: "clamp(20px,3vw,34px)", margin: "0 0 10px" }}>Coffee</h3>{dish("Bandarban pour-over", "Washed, citrus and honey", "৳280")}{dish("Flat white", "Double shot, steamed milk", "৳320")}{dish("Gur latte", "Date-palm jaggery, oat milk", "৳360")}{dish("Cold brew", "18 hours, served on ice", "৳300")}</div>
          <div style={pageStyle}><h3 style={{ fontSize: "clamp(20px,3vw,34px)", margin: "0 0 10px" }}>চা</h3>{dish("দুধ চা", "আদা আর এলাচ", "৳৮০")}{dish("Sylhet green", "Loose leaf, second flush", "৳180")}{dish("Tulsi lemon", "Caffeine free", "৳160")}</div>
          {pic("/process/packaging.webp")}
          <div style={pageStyle}><h3 style={{ fontSize: "clamp(20px,3vw,34px)", margin: "0 0 10px" }}>Small plates</h3>{dish("Shingara, three ways", "Potato, liver, cauliflower", "৳220")}{dish("Egg paratha roll", "With mint chutney", "৳260")}{dish("Pitha plate", "Chitoi, bhapa, patishapta", "৳340")}</div>
          {pic("/work/sobuj.webp")}
          <div style={{ ...pageStyle, background: "#1a1510", color: "#d8cfbf", justifyContent: "flex-end" }}><b style={{ color: "#f2b705" }}>Open 8 am to 11 pm</b><span>House 41, Road 27, Dhanmondi</span></div>
        </FlipBook>
      </div>
    </div>
  );
}

function TestimonialSliderPreview() {
  const items = [
    { quote: "They redid our bags and our website in six weeks. Online orders tripled before Eid.", name: "Farzana Akter", role: "Founder, Nodi Coffee" },
    { quote: "The first agency that set our Bangla properly. Our customers noticed.", name: "Tanvir Hossain", role: "Marketing lead, Sobuj Pata" },
    { quote: "আমাদের ওয়েবসাইট এখন পুরনো ফোনেও দ্রুত খোলে। রোগীরা সহজে অ্যাপয়েন্টমেন্ট নিতে পারেন।", name: "ডা. নুসরাত জাহান", role: "Shapla Health" },
    { quote: "Clear prices, clear weeks, and they answered on WhatsApp at 11 pm before launch.", name: "Rafiq Ahmed", role: "Night Bus" },
  ];
  return (
    <div className="pv-center">
      <div style={{ width: "min(820px, 100%)" }}>
        <TestimonialSlider items={items} accent="#f2b705" interval={5000} quoteClassName="pv-ts-q" />
      </div>
      <style>{`.pv-ts-q{font-stretch:80%}`}</style>
    </div>
  );
}

function StepFormPreview() {
  const field = { display: "grid", gap: 6, marginBottom: 16, fontSize: 14, fontWeight: 600 } as const;
  const input = { font: "inherit", fontWeight: 400, fontSize: 16, padding: "12px 14px", borderRadius: 10, border: "1px solid #333", background: "#141414", color: "#f2f2f2" } as const;
  const chips = ["Branding", "Website", "Shop", "Motion"];
  return (
    <div className="pv-center">
      <div style={{ width: "min(560px, 100%)" }}>
        <h2 className="pv-title" style={{ fontSize: "clamp(36px,6vw,56px)", marginBottom: 24 }}>Start a project</h2>
        <StepForm
          buttonClassName="pv-btn"
          onSubmit={() => new Promise((r) => setTimeout(r, 900))}
          done={<div style={{ padding: "40px 0" }}><h3 style={{ fontSize: 32, margin: 0 }}>Thanks, we got it.</h3><p className="pv-sub">We&apos;ll reply within a day.</p></div>}
          steps={[
            {
              title: "Project",
              content: (
                <>
                  <p style={{ margin: "0 0 12px", fontWeight: 600 }}>What do you need?</p>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
                    {chips.map((c) => (
                      <label key={c} className="pv-chip"><input type="checkbox" name="need" value={c} /> {c}</label>
                    ))}
                  </div>
                  <label style={field}>Budget<select name="budget" style={input} required defaultValue=""><option value="" disabled>Choose one</option><option>Under ৳1,00,000</option><option>৳1–3 lakh</option><option>Over ৳3 lakh</option></select></label>
                </>
              ),
              validate: (d) => (d.getAll("need").length ? undefined : "Pick at least one thing you need."),
            },
            {
              title: "About you",
              content: (
                <>
                  <label style={field}>Name<input name="name" required style={input} autoComplete="name" /></label>
                  <label style={field}>Email<input name="email" type="email" required style={input} autoComplete="email" /></label>
                  <label style={field}>Phone (optional)<input name="phone" type="tel" style={input} placeholder="+880" autoComplete="tel" /></label>
                </>
              ),
            },
            {
              title: "Details",
              content: (
                <>
                  <label style={field}>Tell us about it<textarea name="about" rows={4} required style={input} /></label>
                  <label style={field}>Launch by<input name="date" type="month" style={input} /></label>
                </>
              ),
            },
          ]}
        />
      </div>
      <style>{`.pv-chip{display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:99px;border:1px solid #333;cursor:pointer;font-weight:600}.pv-chip:has(input:checked){background:#f2b705;color:#111;border-color:#f2b705}.pv-chip input{accent-color:#111}`}</style>
    </div>
  );
}

function CircularTextPreview() {
  return (
    <div>
      <div className="pv-center" style={{ minHeight: "100vh" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 56, alignItems: "center", justifyContent: "center" }}>
          <CircularText text="Scroll down · Scroll down · Scroll down · " size={170}>
            <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="#f2b705" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
          </CircularText>
          <CircularText text="Oxbow studio ✦ Dhaka ✦ Since 2019 ✦ " size={220} speed={-12} style={{ color: "#f2b705" }}>
            <b style={{ fontSize: 34, fontWeight: 800, fontStretch: "62%" }}>OX</b>
          </CircularText>
          <CircularText text="ব্র্যান্ড · ওয়েবসাইট · মোশন · ঢাকা · ব্র্যান্ড · ওয়েবসাইট · মোশন · ঢাকা · " size={190} fontScale={0.1}>
            <span style={{ width: 54, height: 54, borderRadius: "50%", background: "#f2b705", display: "block" }} />
          </CircularText>
        </div>
      </div>
      <Spacer h="120vh"><p className="pv-sub">Keep scrolling: the badges spin faster</p></Spacer>
      <Hint>Scroll to speed them up</Hint>
    </div>
  );
}

function RotatingWordsPreview() {
  return (
    <div className="pv-center">
      <div className="pv-col" style={{ gap: 36 }}>
        <h1 className="pv-title" style={{ textAlign: "center" }}>
          We build <RotatingWords words={["brands", "websites", "shops", "apps"]} style={{ color: "#f2b705" }} />
          <br />for people who make things.
        </h1>
        <h2 style={{ fontSize: "clamp(28px, 5vw, 56px)", fontWeight: 800, margin: 0, textAlign: "center" }}>
          আমরা তৈরি করি <RotatingWords words={["ব্র্যান্ড", "ওয়েবসাইট", "অ্যাপ"]} effect="flip" style={{ color: "#f2b705" }} interval={2600} />
        </h2>
      </div>
    </div>
  );
}

function DrawSVGPreview() {
  const stroke = { fill: "none", stroke: "#f2b705", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <div>
      <div className="pv-center" style={{ minHeight: "100vh" }}>
        <div className="pv-col" style={{ gap: 20 }}>
          <DrawSVG duration={2600} style={{ width: "min(420px, 80vw)" }}>
            <svg viewBox="0 0 400 300" role="img" aria-label="A line drawing of a steaming mug">
              <path d="M150 70c-14 18 14 30 0 48M190 60c-16 22 16 34 0 58M230 70c-14 18 14 30 0 48" {...stroke} strokeWidth={2.5} />
              <path d="M110 130h170v70c0 34-28 56-62 56h-46c-34 0-62-22-62-56z" {...stroke} style={{ fill: "rgba(242,183,5,.18)" }} />
              <path d="M280 150c40-6 52 40 8 52" {...stroke} />
              <path d="M70 272c80 14 180 14 260 0" {...stroke} />
              <path d="M120 200c30 10 60-6 90 4s50 6 70-4" {...stroke} strokeWidth={2} />
            </svg>
          </DrawSVG>
          <p className="pv-sub">Drawn once as it comes into view</p>
        </div>
      </div>
      <div style={{ display: "grid", placeItems: "center", padding: "10vh 20px 40vh" }}>
        <p className="pv-sub" style={{ marginBottom: 20 }}>This one follows your scroll</p>
        <DrawSVG trigger="scroll" scrollLength={0.9} style={{ width: "min(760px, 92vw)" }}>
          <svg viewBox="0 0 760 260" role="img" aria-label="A route from the studio to the riverfront">
            <path d="M30 220C120 220 120 60 230 60s110 140 230 140 110-150 270-150" fill="none" stroke="#f2b705" strokeWidth="4" strokeLinecap="round" />
            <circle cx="30" cy="220" r="9" fill="#f2b705" stroke="#f2b705" strokeWidth="2" />
            <circle cx="730" cy="50" r="9" fill="#f2b705" stroke="#f2b705" strokeWidth="2" />
          </svg>
        </DrawSVG>
      </div>
      <Hint>Scroll down for the second drawing</Hint>
    </div>
  );
}

function StackScrollPreview() {
  const cards = [
    { t: "Branding", d: "Names, logos, packaging and signs.", img: "/process/wordmark.webp", bg: "#f2b705", fg: "#111" },
    { t: "Websites", d: "Fast, editable, properly Bangla.", img: "/process/website.webp", bg: "#1f2a44", fg: "#f2f2f2" },
    { t: "Packaging", d: "Boxes and bags people keep.", img: "/process/packaging.webp", bg: "#efebe2", fg: "#111" },
    { t: "Motion", d: "Logos and stories that move.", img: "/work/nightbus.webp", bg: "#2b2b2b", fg: "#f2f2f2" },
  ];
  return (
    <div style={{ padding: "0 clamp(16px, 5vw, 64px)" }}>
      <Spacer h="45vh"><h2 className="pv-title">What we do</h2></Spacer>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <StackScroll top={40} peek={16}>
          {cards.map((c) => (
            <article key={c.t} style={{ background: c.bg, color: c.fg, borderRadius: 18, padding: "clamp(20px,4vw,40px)", minHeight: "60vh", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, alignItems: "center", boxShadow: "0 -10px 40px rgba(0,0,0,.25)" }} className="pv-stack-card">
              <div>
                <h3 style={{ fontSize: "clamp(40px,7vw,88px)", fontWeight: 800, fontStretch: "62%", lineHeight: 0.9, margin: 0 }}>{c.t}</h3>
                <p style={{ fontSize: 18, opacity: 0.8 }}>{c.d}</p>
              </div>
              <img src={c.img} alt="" style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 12 }} />
            </article>
          ))}
        </StackScroll>
      </div>
      <Spacer h="70vh" />
      <Hint>Scroll: cards stack up</Hint>
      <style>{`@media (max-width:640px){.pv-stack-card{grid-template-columns:1fr!important}}`}</style>
    </div>
  );
}

const places: { name: string; at: LatLng; zoom: number }[] = [
  { name: "Dhaka", at: [23.7808, 90.4065], zoom: 12 },
  { name: "Chattogram", at: [22.3569, 91.8217], zoom: 12 },
  { name: "Sylhet", at: [24.8949, 91.8687], zoom: 13 },
  { name: "Cox's Bazar", at: [21.4272, 92.0058], zoom: 13 },
];

function MapViewPreview() {
  const ref = useRef<MapApi>(null);
  const route: LatLng[] = [[23.7547, 90.3711], [23.7566, 90.3757], [23.7609, 90.3734], [23.7596, 90.3800], [23.7590, 90.3870], [23.7579, 90.3897], [23.7510, 90.3930]];
  const zone: LatLng[] = [[23.8000, 90.4050], [23.8000, 90.4250], [23.7720, 90.4250], [23.7720, 90.4050]];
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", gap: 14, padding: "24px clamp(16px,4vw,48px)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {places.map((p) => (
          <button key={p.name} className="pv-btn" onClick={() => ref.current?.flyTo(p.at, p.zoom)}>{p.name}</button>
        ))}
      </div>
      <MapView ref={ref} center={places[0].at} zoom={13} style={{ height: "min(70vh, 620px)", borderRadius: 14 }} label="Map of Bangladesh">
        <MapPath points={zone} closed color="#f2b705" fillOpacity={0.18} width={2} title="Gulshan and Banani" />
        <MapPath points={route} color="#111" width={5} />
        <MapPath points={route} color="#f2b705" width={3} dashed />
        {places.map((p) => (
          <MapMarker key={p.name} position={p.at}>
            <span style={{ display: "block", background: "#111", color: "#fff", fontWeight: 700, fontSize: 13, padding: "6px 10px", borderRadius: 99, boxShadow: "0 4px 12px rgba(0,0,0,.25)" }}>{p.name}</span>
          </MapMarker>
        ))}
      </MapView>
      <Hint>Drag · Ctrl/⌘ + scroll to zoom · click a city</Hint>
    </div>
  );
}

function ContactMapPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "24px clamp(16px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 20 }}>Visit the studio</h2>
      <ContactMap
        position={[23.7461, 90.3742]}
        name="Oxbow Studio"
        address={<>House 12, Road 4, Dhanmondi<br />Dhaka 1205</>}
        details={<>Sun–Thu, 10 am to 7 pm<br />+880 1700 000000</>}
        height="min(68vh, 560px)"
      />
    </div>
  );
}

const branches = [
  { id: "dh27", name: "Meghna Homes Dhanmondi 27", position: [23.7563, 90.3735] as LatLng, address: "House 41, Road 27, Dhanmondi", hours: "8 am – 11 pm", phone: "+880 1700 000001", tags: ["Roastery", "Parking"] },
  { id: "gul1", name: "Meghna Homes Gulshan 1", position: [23.7808, 90.4165] as LatLng, address: "Gulshan Avenue, Gulshan 1", hours: "7 am – 12 am", phone: "+880 1700 000002", tags: ["Open late"] },
  { id: "gul2", name: "Meghna Homes Gulshan 2", position: [23.7949, 90.4145] as LatLng, address: "Road 90, Gulshan 2", hours: "8 am – 11 pm", tags: ["Outdoor seats"] },
  { id: "ban11", name: "Meghna Homes Banani 11", position: [23.7937, 90.4066] as LatLng, address: "Road 11, Banani", hours: "8 am – 11 pm" },
  { id: "utt7", name: "Meghna Homes Uttara", position: [23.874, 90.398] as LatLng, address: "Sector 7, Uttara", hours: "9 am – 10 pm", tags: ["Parking"] },
  { id: "mir10", name: "Meghna Homes Mirpur 10", position: [23.8069, 90.3687] as LatLng, address: "Mirpur 10 Circle", hours: "9 am – 10 pm" },
  { id: "bash", name: "Meghna Homes Bashundhara", position: [23.813, 90.424] as LatLng, address: "Block C, Bashundhara R/A", hours: "8 am – 11 pm" },
  { id: "moti", name: "Meghna Homes Motijheel", position: [23.7275, 90.421] as LatLng, address: "Shapla Chattar, Motijheel", hours: "7 am – 8 pm", tags: ["Takeaway"] },
  { id: "ctg", name: "Meghna Homes Chattogram", position: [22.359, 91.8215] as LatLng, address: "GEC Circle, Chattogram", hours: "8 am – 11 pm" },
  { id: "syl", name: "Meghna Homes Sylhet", position: [24.896, 91.868] as LatLng, address: "Zindabazar, Sylhet", hours: "9 am – 10 pm" },
];

function StoreLocatorPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "24px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 18 }}>Find a café</h2>
      <StoreLocator stores={branches} height="min(78vh, 640px)" />
    </div>
  );
}

const zones = [
  { id: "north", name: "Dhaka North", fee: 60, time: "Same day", color: "#22c55e", polygon: [[23.8, 90.355], [23.85, 90.35], [23.89, 90.375], [23.895, 90.43], [23.84, 90.455], [23.785, 90.44], [23.775, 90.39]] as LatLng[] },
  { id: "south", name: "Dhaka South", fee: 60, time: "Same day", color: "#3b82f6", polygon: [[23.8, 90.355], [23.775, 90.39], [23.785, 90.44], [23.74, 90.455], [23.695, 90.43], [23.69, 90.38], [23.72, 90.345], [23.765, 90.34]] as LatLng[] },
  { id: "greater", name: "Savar, Gazipur, Narayanganj", fee: 120, time: "1–2 days", color: "#f2b705", polygon: [[24.02, 90.25], [24.05, 90.45], [23.95, 90.55], [23.62, 90.55], [23.58, 90.45], [23.62, 90.25], [23.8, 90.2]] as LatLng[] },
];

function DeliveryZonesPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "24px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 18 }}>Delivery charge</h2>
      <DeliveryZones zones={zones} outside={{ fee: 150, time: "3–5 days by courier" }} countryCodes={["bd"]} height="min(62vh, 520px)" />
    </div>
  );
}

const listings = [
  { id: "l1", position: [23.7935, 90.4152] as LatLng, price: 32000000, title: "Lake-view apartment, Gulshan 2", type: "Apartment", facts: ["4 beds", "2,650 sq ft"], image: "/work/padma.webp" },
  { id: "l2", position: [23.7812, 90.4171] as LatLng, price: 18500000, title: "Gulshan 1 apartment", type: "Apartment", facts: ["3 beds", "1,850 sq ft"] },
  { id: "l3", position: [23.7941, 90.4048] as LatLng, price: 14500000, title: "Banani family flat", type: "Apartment", facts: ["3 beds", "1,600 sq ft"] },
  { id: "l4", position: [23.7952, 90.4076] as LatLng, price: 45000000, title: "Office floor, Banani 11", type: "Office", facts: ["4,200 sq ft"] },
  { id: "l5", position: [23.7559, 90.3748] as LatLng, price: 12500000, title: "Dhanmondi 27 apartment", type: "Apartment", facts: ["3 beds", "1,450 sq ft"] },
  { id: "l6", position: [23.7469, 90.3768] as LatLng, price: 9800000, title: "Dhanmondi lakeside flat", type: "Apartment", facts: ["2 beds", "1,100 sq ft"] },
  { id: "l7", position: [23.8155, 90.4262] as LatLng, price: 7500000, title: "Bashundhara 3 katha plot", type: "Plot", facts: ["3 katha"], image: "/estate/plan.svg" },
  { id: "l8", position: [23.8188, 90.4305] as LatLng, price: 11000000, title: "Bashundhara 5 katha plot", type: "Plot", facts: ["5 katha"], image: "/estate/plan.svg" },
  { id: "l9", position: [23.8735, 90.3995] as LatLng, price: 8200000, title: "Uttara sector 7 apartment", type: "Apartment", facts: ["3 beds", "1,350 sq ft"] },
  { id: "l10", position: [23.8701, 90.3911] as LatLng, price: 6400000, title: "Uttara starter flat", type: "Apartment", facts: ["2 beds", "980 sq ft"] },
  { id: "l11", position: [23.7282, 90.4188] as LatLng, price: 28000000, title: "Motijheel office", type: "Office", facts: ["3,100 sq ft"] },
  { id: "l12", position: [23.8074, 90.3672] as LatLng, price: 7200000, title: "Mirpur 10 apartment", type: "Apartment", facts: ["3 beds", "1,250 sq ft"] },
];

function ListingsMapPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "24px clamp(12px,4vw,48px)" }}>
      <ListingsMap
        listings={listings}
        priceRanges={[{ label: "Under ৳1Cr", max: 10000000 }, { label: "৳1–2Cr", min: 10000000, max: 20000000 }, { label: "Over ৳2Cr", min: 20000000 }]}
        height="min(70vh, 600px)"
        color="#f2b705"
      />
    </div>
  );
}

function StoryMapPreview() {
  const chapters = [
    { id: "c1", pin: "2019", title: "Two people, one room", position: [23.7461, 90.3742] as LatLng, zoom: 15, body: <p>A rented room on Road 4, Dhanmondi, and one borrowed laptop.</p> },
    { id: "c2", pin: "2021", title: "First big client", position: [22.1953, 92.2184] as LatLng, zoom: 11, body: <p>Nodi Coffee, roasting beans from the Bandarban hills.</p>, image: "/work/nodi.webp" },
    { id: "c3", pin: "2022", title: "A studio in Chattogram", position: [22.3569, 91.8217] as LatLng, zoom: 13, body: <p>Five people, a view of the port, and the Night Bus campaign.</p> },
    { id: "c4", pin: "2024", title: "Into the tea gardens", position: [24.3065, 91.7296] as LatLng, zoom: 12, body: <p>সবুজ পাতা: a tea brand from Sreemangal, in Bangla first.</p>, image: "/work/sobuj.webp" },
    { id: "c5", pin: "2026", title: "Back in Dhaka, bigger", position: [23.7925, 90.4078] as LatLng, zoom: 15, body: <p>A new office in Banani, and room for twelve.</p> },
  ];
  return (
    <div style={{ padding: "0 clamp(12px,4vw,48px)" }}>
      <Spacer h="40vh"><h2 className="pv-title">Our story</h2></Spacer>
      <StoryMap chapters={chapters} />
      <Hint>Scroll through the chapters</Hint>
    </div>
  );
}

const deliveryRoute: LatLng[] = [[23.7547, 90.3711], [23.7566, 90.3757], [23.7609, 90.3734], [23.7598, 90.3790], [23.7592, 90.3850], [23.7579, 90.3897], [23.7545, 90.3915], [23.7510, 90.3930]];

function LiveTrackerPreview() {
  const [p, setP] = useState(0.05);
  useEffect(() => {
    const t = setInterval(() => setP((x) => (x >= 1 ? 0.05 : Math.min(1, x + 0.07))), 1200);
    return () => clearInterval(t);
  }, []);
  const step = p >= 1 ? 3 : p > 0.1 ? 2 : 1;
  const mins = Math.max(0, Math.round((1 - p) * 18));
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "24px clamp(12px,4vw,48px)" }}>
      <LiveTracker
        route={deliveryRoute}
        progress={p}
        step={step}
        eta={p >= 1 ? "Arrived" : `${mins} min`}
        detail="Rakib · Honda CB Hornet · Order #4821"
        height="min(72vh, 600px)"
      />
    </div>
  );
}

const demoLogos = [
  ["Nodi Coffee", "nodi"], ["Riverline", "riverline"], ["Shapla Bank", "shapla"], ["Meghna Tea", "meghna"],
  ["Kantha & Co", "kantha"], ["Lalbagh Press", "lalbagh"], ["Ilish Foods", "ilish"], ["Rickshaw Labs", "rickshaw"],
  ["Sundarban Travel", "sundarban"], ["Dhaka Transit", "transit"], ["Padma Steel", "padma"], ["tarapay", "tara"],
  ["Sobuj Health", "sobuj"], ["Kopotaksha Books", "boi"], ["Jamdani Studio", "jamdani"], ["Bengal Textile", "bengal"],
].map(([name, f]) => ({ name, src: `/logos/${f}.svg` }));

function LogoMarqueePreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", gap: 48 }}>
      <Spacer h="34vh"><h2 className="pv-title" style={{ textAlign: "center" }}>Trusted by teams across Bangladesh</h2></Spacer>
      <LogoMarquee logos={demoLogos} rows={2} mono="white" />
      <Spacer h="60vh"><Hint>Scroll, hover, or drag a row</Hint></Spacer>
    </div>
  );
}

function LogoShowcasePreview() {
  const cards: Record<string, Partial<import("animbits/logo-showcase").ShowcaseLogo>> = {
    "Nodi Coffee": { tag: "Brand, online shop", stat: { value: "+38%", label: "online sales in six months" }, quote: "Launch week, our orders doubled and the new packaging sold out.", person: "Farhana Akter", role: "Founder", href: "#nodi" },
    "Shapla Bank": { tag: "App, design system", stat: { value: "4.7★", label: "app rating, up from 3.1" }, quote: "Customers finally find transfers without calling us.", person: "Imran Hossain", role: "Head of Digital", href: "#shapla" },
    "Meghna Tea": { tag: "Packaging", stat: { value: "12", label: "new export markets" }, quote: "The tins do the selling for us abroad.", person: "Nusrat Jahan", role: "Export lead", href: "#meghna" },
    "Rickshaw Labs": { tag: "Website", stat: { value: "3×", label: "more job applications" }, href: "#rickshaw" },
    "Sundarban Travel": { tag: "Booking site", stat: { value: "−41%", label: "drop-off at checkout" }, quote: "Bookings on phones overtook desktop within a month.", person: "Tanvir Rahman", role: "CEO", href: "#sundarban" },
    tarapay: { tag: "Brand, launch", stat: { value: "200k", label: "sign-ups in the first quarter" }, href: "#tarapay" },
    "Sobuj Health": { tag: "Patient app", quote: "Appointments booked online went from a few to most of them.", person: "Dr. Sabrina Karim", role: "Medical director", href: "#sobuj" },
    "Kopotaksha Books": { tag: "Online shop", stat: { value: "৳1.2Cr", label: "sales in the first year" }, href: "#kopotaksha" },
  };
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "40px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 24 }}>People we've worked with</h2>
      <LogoShowcase logos={demoLogos.slice(0, 12).map((l) => ({ ...l, ...cards[l.name] }))} mono="white" />
    </div>
  );
}

function LogoOrbitPreview() {
  const partners = demoLogos.filter((l) => l.name !== "tarapay").slice(0, 13);
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", gap: 16, padding: "20px 16px" }}>
      <h2 className="pv-title" style={{ textAlign: "center" }}>tarapay works with</h2>
      <LogoOrbit
        mono="white"
        size="min(620px, 100%, 74vh)"
        logos={partners}
        center={
          <span style={{ display: "grid", placeItems: "center", width: "clamp(76px, 20vw, 112px)", aspectRatio: "1", borderRadius: 24, background: "#fff", boxShadow: "0 12px 40px rgba(0,0,0,.4)" }}>
            <img src="/logos/tara.svg" alt="tarapay" style={{ width: "76%" }} />
          </span>
        }
      />
    </div>
  );
}

const industries: Record<string, string | string[]> = {
  "Nodi Coffee": "Food", "Riverline": "Finance", "Shapla Bank": "Finance", "Meghna Tea": ["Food", "Export"],
  "Kantha & Co": ["Retail", "Fashion"], "Lalbagh Press": "Media", "Ilish Foods": ["Food", "Export"], "Rickshaw Labs": "Tech",
  "Sundarban Travel": "Travel", "Dhaka Transit": ["Travel", "Tech"], "Padma Steel": ["Industry", "Export"], tarapay: ["Finance", "Tech"],
  "Sobuj Health": "Health", "Kopotaksha Books": ["Retail", "Media"], "Jamdani Studio": "Fashion", "Bengal Textile": ["Fashion", "Industry", "Export"],
};

function LogoFilterPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "40px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 20 }}>Clients by industry</h2>
      <LogoFilter
        mono="white"
        categories={["Food", "Finance", "Fashion", "Tech", "Travel", "Export"]}
        logos={demoLogos.map((l) => ({ ...l, category: industries[l.name] ?? "Other" }))}
      />
    </div>
  );
}

const estateSlides = [
  { image: "/estate/villa-1.webp", alt: "A white modern villa with a pool and lawn", title: "The Glass\nPavilion", label: "The Glass Pavilion", text: "Purbachal, Dhaka · Private villas on a 10 katha plot", meta: ["5 bedrooms", "Private pool", "From ৳8.5Cr"], cta: { label: "Book a visit", href: "#visit" } },
  { image: "/estate/living.webp", alt: "A bright living room with floor-to-ceiling windows onto a garden", title: "Light in\nevery room", label: "Living spaces", text: "Floor-to-ceiling glass on the garden side of every home.", meta: ["3.1 m ceilings", "Oak floors"], cta: { label: "See floor plans", href: "#plans" } },
  { image: "/estate/tower-1.webp", alt: "A residential tower with staggered balconies", title: "Meghna\nHeights", label: "Meghna Heights", text: "Gulshan 2 · 14 floors of lake-facing apartments", meta: ["3–4 bed apartments", "Handover 2027", "From ৳3.2Cr"], cta: { label: "Check availability", href: "#units" } },
  { image: "/estate/kitchen.webp", alt: "A dark kitchen with a long island and pendant lights", title: "Kitchens made\nfor company", label: "Kitchens", text: "A long island, quartz tops and a pantry wall.", meta: ["Quartz tops", "Built-in appliances"] },
  { image: "/estate/townhouses.webp", alt: "A row of brick and white townhouses", title: "Banani\nTownhouses", label: "Banani Townhouses", text: "Six family homes on a quiet, tree-lined lane.", meta: ["4 bedrooms", "Roof terrace", "From ৳5.9Cr"], cta: { label: "Register interest", href: "#register" } },
  { image: "/estate/tower-night.webp", alt: "The residential tower lit up at night", title: "Evenings at\nMeghna Heights", label: "Meghna at night", text: "Sky lounge, rooftop pool and 24-hour concierge.", meta: ["Rooftop pool", "Concierge"] },
];

function heroPreview(Comp: typeof HeroMaskSlider, order: number[]) {
  return function HeroPreview() {
    return <Comp slides={order.map((i) => estateSlides[i])} height="100svh" />;
  };
}

function BuildingSelectorPreview() {
  const left = [5, 0, 1, 2, 3, 0, 4, 2, 6, 1, 0, 3, 5, 2];
  const floors = (floorShapes as [number, number][][]).map((points, f) => ({
    id: String(f),
    label: f === 0 ? "Ground · Lobby & shops" : f === floorShapes.length - 1 ? `Floor ${f} · Penthouses` : `Floor ${f}`,
    points,
    available: f === 0 ? undefined : left[f],
    total: f === 0 ? undefined : 6,
    price: f === 0 ? undefined : `From ৳${(2.6 + f * 0.12).toFixed(1)}Cr`,
    note: f === 0 ? "Café, gym and parcel room" : undefined,
  }));
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "32px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 20 }}>Choose your floor</h2>
      <BuildingSelector image="/estate/tower-elev.webp" alt="Meghna Heights, front elevation" floors={floors} style={{ maxWidth: 1000 }} />
    </div>
  );
}

function PanoramaViewerPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "32px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 20 }}>Walk the living room</h2>
      <PanoramaViewer
        src="/estate/pano.webp"
        alt="Living room of the Glass Pavilion, 360° view"
        hotspots={[
          { yaw: 0, pitch: -4, label: "Garden doors", text: "Full-height sliding glass onto the terrace." },
          { yaw: 180, pitch: 0, label: "Feature wall", text: "Room for art up to 2 m wide." },
          { yaw: -60, pitch: -28, label: "Oak floors", text: "Wide planks with underfloor heating." },
        ]}
      />
    </div>
  );
}

function MortgageCalculatorPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "32px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 20 }}>What would it cost each month?</h2>
      <MortgageCalculator style={{ maxWidth: 980 }} />
    </div>
  );
}

function PropertyCardPreview() {
  const im = (n: string, a: string) => ({ src: `/estate/${n}-sm.webp`, alt: a });
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "32px clamp(12px,4vw,48px)" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 22, maxWidth: 1100 }}>
        <PropertyCard href="#a" images={[im("villa-1", "The villa from the garden"), im("living", "Living room"), im("kitchen", "Kitchen"), im("bedroom", "Bedroom")]} price="৳8.5Cr" title="The Glass Pavilion" address="Sector 12, Purbachal, Dhaka" beds={5} baths={5} area="5,400 sq ft" badges={["New", "Private pool"]} />
        <PropertyCard href="#b" images={[im("tower-1", "Meghna Heights"), im("living-empty", "Empty living room"), im("bathroom", "Bathroom")]} price="৳3.2Cr" title="Lake-view apartment" address="Road 90, Gulshan 2, Dhaka" beds={4} baths={3} area="2,650 sq ft" badges={["Handover 2027"]} />
        <PropertyCard href="#c" images={[im("townhouses", "The townhouse row"), im("kitchen", "Kitchen"), im("bedroom", "Bedroom")]} price="৳2.8L" priceNote="/month" title="Banani townhouse" address="Road 11, Banani, Dhaka" beds={4} baths={4} area="3,100 sq ft" badges={["For rent"]} />
      </div>
    </div>
  );
}

const planRooms = [
  { id: "living", name: "Living & dining", size: "34 m²", points: [[0, 0], [520, 0], [520, 420], [0, 420]] as [number, number][], image: "/estate/living-sm.webp", note: "Garden doors along the whole wall" },
  { id: "kitchen", name: "Kitchen", size: "12 m²", points: [[520, 0], [760, 0], [760, 260], [520, 260]] as [number, number][], image: "/estate/kitchen-sm.webp", note: "Island with seating for three" },
  { id: "bed1", name: "Main bedroom", size: "19 m²", points: [[760, 0], [1000, 0], [1000, 380], [760, 380]] as [number, number][], image: "/estate/bedroom-sm.webp", note: "Walk-in wardrobe" },
  { id: "bath1", name: "En-suite", size: "6 m²", points: [[760, 380], [1000, 380], [1000, 520], [760, 520]] as [number, number][], image: "/estate/bathroom-sm.webp" },
  { id: "hall", name: "Hall", size: "9 m²", points: [[520, 260], [760, 260], [760, 520], [520, 520]] as [number, number][] },
  { id: "bed2", name: "Bedroom 2", size: "14 m²", points: [[0, 420], [330, 420], [330, 700], [0, 700]] as [number, number][], image: "/estate/bedroom-sm.webp" },
  { id: "bath2", name: "Bath", size: "5 m²", points: [[330, 420], [520, 420], [520, 600], [330, 600]] as [number, number][], image: "/estate/bathroom-sm.webp" },
  { id: "store", name: "Store", size: "3 m²", points: [[330, 600], [520, 600], [520, 700], [330, 700]] as [number, number][] },
  { id: "bed3", name: "Bedroom 3", size: "13 m²", points: [[520, 520], [1000, 520], [1000, 700], [520, 700]] as [number, number][], image: "/estate/bedroom-sm.webp" },
];

function PlanDoors() {
  // door swings and a sofa, drawn in plan units
  return (
    <g fill="none" stroke="currentColor" strokeWidth="3">
      <path d="M520 330 A70 70 0 0 1 450 400" /><path d="M640 260 A60 60 0 0 1 700 320" /><path d="M760 300 A60 60 0 0 0 700 360" />
      <path d="M330 470 A50 50 0 0 0 380 420" /><path d="M600 520 A60 60 0 0 0 660 580" />
      <rect x="60" y="300" width="240" height="70" rx="14" /><rect x="320" y="120" width="140" height="90" rx="10" />
      <rect x="820" y="60" width="140" height="180" rx="10" />
    </g>
  );
}

function FloorPlanPreview() {
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "32px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 20 }}>Type C · 3 bedrooms</h2>
      <FloorPlan viewBox="0 0 1000 700" rooms={planRooms} title="Type C, 1,850 sq ft" summary="Hover or tap a room to see it." style={{ maxWidth: 1150 }}>
        <PlanDoors />
      </FloorPlan>
    </div>
  );
}

function MiniPlan({ variant }: { variant: number }) {
  const rooms = variant === 0
    ? [[0, 0, 600, 260], [600, 0, 1000, 260], [0, 260, 1000, 700]]
    : variant === 3
    ? [[0, 0, 1000, 420], [0, 420, 500, 700], [500, 420, 1000, 700]]
    : [[0, 0, 500, 350], [500, 0, 1000, 350], [0, 350, 500, 700], [500, 350, 1000, 700]];
  return (
    <svg viewBox="-20 -20 1040 740" aria-hidden="true">
      {rooms.map(([a, b, c, d], i) => (
        <rect key={i} x={a} y={b} width={c - a} height={d - b} fill={["#dbe4ee", "#e7edf3", "#d3dde8", "#e2e8ef"][i % 4]} stroke="#20242a" strokeWidth="12" />
      ))}
      {variant === 0 ? <text x="500" y="500" textAnchor="middle" fontSize="60" fill="#20242a" fontWeight="700">LOBBY</text> : null}
    </svg>
  );
}

function FloorStackPreview() {
  const levels = [
    { id: "g", label: "Ground", plan: <MiniPlan variant={0} />, info: "Lobby, café, parcel room and parking ramp.", facts: ["Café", "Gym", "Parcel room"] },
    { id: "1", label: "Floors 1–6", plan: <MiniPlan variant={1} />, info: "Four apartments per floor, each with a corner balcony.", facts: ["4 apartments", "2–3 beds", "From ৳1.9Cr"] },
    { id: "2", label: "Floors 7–12", plan: <MiniPlan variant={2} />, info: "Lake views from every living room.", facts: ["4 apartments", "3 beds", "From ৳2.7Cr"] },
    { id: "p", label: "Penthouses", plan: <MiniPlan variant={3} />, info: "Two duplex penthouses with private terraces.", facts: ["2 duplexes", "4 beds", "From ৳7.8Cr"] },
  ];
  return (
    <div style={{ padding: "0 clamp(12px,4vw,48px)" }}>
      <Spacer h="70vh"><h2 className="pv-title">Inside Meghna Heights</h2></Spacer>
      <FloorStack levels={levels} />
      <Spacer h="60vh"><Hint>Scroll, then hover or pick a floor</Hint></Spacer>
    </div>
  );
}

function UnitTablePreview() {
  const facing = ["Lake", "Garden", "City", "South"];
  const st = ["available", "available", "reserved", "available", "sold", "available", "sold"] as const;
  const units = Array.from({ length: 24 }, (_, i) => {
    const floor = 12 - Math.floor(i / 2), beds = [3, 4, 2, 3][i % 4];
    const area = beds === 2 ? 1250 : beds === 3 ? 1850 : 2650;
    return { id: `u${i}`, unit: `${floor}${"ABCD"[i % 4]}`, floor, beds, area, price: Math.round(area * (15500 + floor * 260) / 1e5) * 1e5, status: st[(i * 3) % 7], facing: facing[i % 4], href: "#unit" };
  });
  return (
    <div style={{ minHeight: "100vh", display: "grid", alignContent: "center", padding: "32px clamp(12px,4vw,48px)" }}>
      <h2 className="pv-title" style={{ marginBottom: 20 }}>Available apartments</h2>
      <UnitTable units={units} style={{ maxWidth: 1100 }} />
    </div>
  );
}

export const previews: Record<string, () => ReactNode> = {
  "page-transition": PageTransitionPreview,
  "context-cursor": ContextCursorPreview,
  preloader: PreloaderPreview,
  "section-minimap": SectionMinimapPreview,
  "scroll-story": ScrollStoryPreview,
  "frame-scrub": FrameScrubPreview,
  "scroll-timeline": ScrollTimelinePreview,
  "scroll-velocity-text": ScrollVelocityTextPreview,
  "pixel-reveal": PixelRevealPreview,
  "mask-reveal": MaskRevealPreview,
  "before-after": BeforeAfterPreview,
  "video-scrub-card": VideoScrubCardPreview,
  "product-360": Product360Preview,
  "fly-to-cart": FlyToCartPreview,
  "swatch-morph": SwatchMorphPreview,
  "morph-button": MorphButtonPreview,
  "animated-field": AnimatedFieldPreview,
  "rolling-number": RollingNumberPreview,
  "otp-input": OTPInputPreview,
  "stat-chart": StatChartPreview,
  "route-map": RouteMapPreview,
  "logo-wall": LogoWallPreview,
  "logo-marquee": LogoMarqueePreview,
  "logo-showcase": LogoShowcasePreview,
  "logo-orbit": LogoOrbitPreview,
  "building-selector": BuildingSelectorPreview,
  "panorama-viewer": PanoramaViewerPreview,
  "mortgage-calculator": MortgageCalculatorPreview,
  "property-card": PropertyCardPreview,
  "floor-plan": FloorPlanPreview,
  "floor-stack": FloorStackPreview,
  "unit-table": UnitTablePreview,
  "hero-mask": heroPreview(HeroMaskSlider, [0, 1, 2, 3, 4, 5]),
  "hero-circle": heroPreview(HeroCircleSlider, [2, 0, 4, 1, 5, 3]),
  "hero-cube": heroPreview(HeroCubeSlider, [4, 2, 0, 5, 1, 3]),
  "hero-flip": heroPreview(HeroFlipSlider, [1, 3, 0, 2, 5, 4]),
  "hero-blinds": heroPreview(HeroBlindsSlider, [5, 2, 4, 0, 1, 3]),
  "hero-tiles": heroPreview(HeroTilesSlider, [3, 1, 0, 4, 2, 5]),
  "hero-doors": heroPreview(HeroDoorsSlider, [0, 4, 2, 1, 3, 5]),
  "hero-parallax": heroPreview(HeroParallaxSlider, [2, 5, 0, 4, 1, 3]),
  "hero-stack": heroPreview(HeroStackSlider, [4, 0, 5, 2, 3, 1]),
  "hero-liquid": heroPreview(HeroLiquidSlider, [1, 0, 2, 5, 4, 3]),
  "logo-filter": LogoFilterPreview,
  "particle-morph": ParticleMorphPreview,
  "text-dissolve": TextDissolvePreview,
  "liquid-chrome": LiquidChromePreview,
  "stacked-cards": StackedCardsPreview,
  "silk-background": SilkBackgroundPreview,
  "hover-preview": HoverPreviewPreview,
  "holo-card": HoloCardPreview,
  "ring-gallery": RingGalleryPreview,
  "physics-tags": PhysicsTagsPreview,
  "dot-globe": DotGlobePreview,
  "property-map": PropertyMapPreview,
  "menu-overlay": MenuOverlayPreview,
  "split-reveal": SplitRevealPreview,
  "text-roll": TextRollPreview,
  "text-scramble": TextScramblePreview,
  "horizontal-scroll": HorizontalScrollPreview,
  "scroll-zoom": ScrollZoomPreview,
  "curtain-footer": CurtainFooterPreview,
  "image-trail": ImageTrailPreview,
  "drag-canvas": DragCanvasPreview,
  "liquid-image": LiquidImagePreview,
  "product-loupe": ProductLoupePreview,
  "flashlight-reveal": FlashlightRevealPreview,
  "sound-toggle": SoundTogglePreview,
  reveal: RevealPreview,
  "parallax-image": ParallaxImagePreview,
  "magnetic-button": MagneticButtonPreview,
  accordion: AccordionPreview,
  lightbox: LightboxPreview,
  "morph-tabs": MorphTabsPreview,
  "theme-toggle": ThemeTogglePreview,
  toaster: ToasterPreview,
  countdown: CountdownPreview,
  "flip-book": FlipBookPreview,
  "testimonial-slider": TestimonialSliderPreview,
  "step-form": StepFormPreview,
  "circular-text": CircularTextPreview,
  "rotating-words": RotatingWordsPreview,
  "draw-svg": DrawSVGPreview,
  "stack-scroll": StackScrollPreview,
  "map-view": MapViewPreview,
  "contact-map": ContactMapPreview,
  "store-locator": StoreLocatorPreview,
  "delivery-zones": DeliveryZonesPreview,
  "listings-map": ListingsMapPreview,
  "story-map": StoryMapPreview,
  "live-tracker": LiveTrackerPreview,
};

export default function Preview({ slug }: { slug: string }) {
  const P = previews[slug];
  return P ? <P /> : <div className="pv-center">No preview</div>;
}
