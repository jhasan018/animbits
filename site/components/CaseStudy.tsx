"use client";

import { Morph, TransitionLink, useTransitionRouter } from "animbits/page-transition";
import type { Project } from "@/lib/work";
import Nav from "./Nav";
import Stat from "./Stat";
import { BeforeAfter } from "animbits/before-after";
import { MaskReveal } from "animbits/mask-reveal";
import { PixelReveal } from "animbits/pixel-reveal";
import { VideoScrubCard } from "animbits/video-scrub-card";
import ShopDemo from "./ShopDemo";
import SignInDemo from "./SignInDemo";
import NightRoutes from "./NightRoutes";
import Tag from "./Tag";

export default function CaseStudy({ p, next }: { p: Project; next: Project }) {
  const router = useTransitionRouter();
  return (
    <>
      <Nav />
      <main className="wrap">
        <button className="back" onClick={() => (history.length > 1 ? router.back() : router.push("/demo#work"))}>
          ← All work
        </button>
        <div className="zone">
          <Tag names={["PageTransition", "Morph"]} />
          <Morph as="h1" name={`title-${p.slug}`} className="display case-title" lang={p.lang}>
            {p.title}
          </Morph>
          <p className="lede muted" style={{ margin: "20px 0 40px" }}>{p.summary}</p>
          <div className="case-hero">
            <Morph as="img" name={`img-${p.slug}`} src={p.image} alt="" />
          </div>
        </div>
        <dl className="case-meta">
          <div><dt>Client</dt><dd>{p.client}</dd></div>
          <div><dt>Year</dt><dd>{p.year}</dd></div>
          <div><dt>What we did</dt><dd>{p.services}</dd></div>
          <div><dt>Type</dt><dd>{p.kind}</dd></div>
        </dl>
        <div className="case-body">
          <div><h2>The problem</h2><p>{p.challenge}</p></div>
          <div><h2>What we made</h2><p>{p.made}</p></div>
        </div>
        {p.before ? (
          <section className="case-ba zone" aria-label="Before and after">
            <Tag names={["BeforeAfter"]} />
            <BeforeAfter before={p.before.src} beforeAlt={p.before.alt} after={p.image} afterAlt={`After: ${p.title}`} divider="torn" initial={42} />
            <p className="small muted">{p.before.caption}</p>
          </section>
        ) : null}
        {p.gallery ? (
          <section className="case-gallery zone" aria-label="More from the project">
            <Tag names={["MaskReveal", "PixelReveal"]} />
            {p.gallery.map((g) => (
              <figure key={g.src} className={g.wide ? "wide" : undefined}>
                {g.reveal === "dither" ? (
                  <PixelReveal src={g.src} alt={g.alt} mode="dither" duration={1500} loading="lazy" />
                ) : (
                  <MaskReveal src={g.src} alt={g.alt} variant={g.reveal} direction={g.reveal === "lines" ? "right" : "right"} duration={g.reveal === "brush" ? 1500 : 1100} loading="lazy" />
                )}
              </figure>
            ))}
          </section>
        ) : null}
        {p.video ? (
          <section className="case-video zone" aria-label={p.video.title}>
            <Tag names={["VideoScrubCard"]} />
            <VideoScrubCard src={p.video.src} poster={p.video.poster} alt={p.video.alt} className="case-vsc">
              <span className="case-vsc-title">{p.video.title}</span>
            </VideoScrubCard>
            <p className="small muted">Hover and move sideways to walk along it. On a phone it plays by itself.</p>
          </section>
        ) : null}
        {p.shop ? <ShopDemo /> : null}
        {p.signIn ? <SignInDemo /> : null}
        {p.routes ? <NightRoutes /> : null}
        <div className="stats zone">
          <Tag names={p.stats.some((x) => x.chart) ? ["StatChart"] : ["RollingNumber"]} />
          {p.stats.map((s) => (
            <Stat key={s.label} {...s} />
          ))}
        </div>
        <TransitionLink href={`/demo/work/${next.slug}`} transition="slide" className="next" data-cursor="Next">
          <div>
            <p className="small muted" style={{ margin: "0 0 8px" }}>Next project</p>
            <span className="display" style={{ fontSize: "clamp(48px, 7vw, 104px)" }} lang={next.lang}>{next.title}</span>
          </div>
          <img src={next.image} alt="" loading="lazy" />
        </TransitionLink>
      </main>
    </>
  );
}
