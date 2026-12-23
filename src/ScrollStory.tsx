"use client";

import { Children, isValidElement, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from "react";

type StepProps = {
  /** What the pinned side shows while this step is active: an image, a video, any element. */
  media: ReactNode;
  children?: ReactNode;
  className?: string;
};

/** One text step of a <ScrollStory>. */
export function ScrollStep({ children }: StepProps) {
  return <>{children}</>;
}

type ScrollStoryProps = {
  /** <ScrollStep media={…}>…</ScrollStep> elements. */
  children: ReactNode;
  /** Side of the pinned media on wide screens. */
  side?: "left" | "right";
  /** How the media changes between steps. */
  transition?: "fade" | "slide" | "zoom" | "clip";
  /** Length of the media change, in ms. */
  duration?: number;
  /** Distance of the pinned media from the top of the screen (e.g. your header height). Any CSS length. */
  top?: string;
  /** Height of the pinned media on wide screens. */
  mediaHeight?: string;
  /** Minimum height of each step. Taller steps mean more scrolling per step. */
  stepHeight?: string;
  /** Below this width (px) the media pins to the top and the text scrolls beneath it. */
  breakpoint?: number;
  /** Height of the pinned media on narrow screens. */
  mobileMediaHeight?: string;
  /** Opacity of the steps that are not active (1 = no dimming). */
  dimInactive?: number;
  /** Space between the text and the media. */
  gap?: string;
  className?: string;
  /** Class for the media frame (border radius, background…). */
  mediaClassName?: string;
  onStepChange?: (index: number) => void;
};

/**
 * Scrollytelling: text steps scroll past while the media beside them stays pinned and changes with each step.
 *
 *   <ScrollStory>
 *     <ScrollStep media={<img src="/a.jpg" alt="" />}><h3>One</h3><p>…</p></ScrollStep>
 *     <ScrollStep media={<video src="/b.mp4" muted loop playsInline />}><h3>Two</h3></ScrollStep>
 *   </ScrollStory>
 */
export default function ScrollStory({
  children,
  side = "right",
  transition = "fade",
  duration = 600,
  top = "10vh",
  mediaHeight = "80vh",
  stepHeight = "90vh",
  breakpoint = 768,
  mobileMediaHeight = "45vh",
  dimInactive = 0.3,
  gap = "clamp(24px, 5vw, 80px)",
  className = "",
  mediaClassName = "",
  onStepChange,
}: ScrollStoryProps) {
  const uid = "ab-story-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const rootRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const onChangeRef = useRef(onStepChange);
  onChangeRef.current = onStepChange;

  const steps = Children.toArray(children).filter(
    (c): c is ReactElement<StepProps> => isValidElement(c) && (c.props as StepProps).media !== undefined
  );

  // Active step = the last one whose top has passed the reading line.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nodes = () => Array.from(root.querySelectorAll<HTMLElement>(`.${uid}-step`));
    const narrow = window.matchMedia(`(max-width: ${breakpoint - 0.02}px)`);
    let raf = 0;
    let listening = false;
    let current = -1;
    const measure = () => {
      raf = 0;
      const vh = window.innerHeight;
      // On phones the text is visible below the pinned media, so read lower on the screen.
      const line = vh * (narrow.matches ? 0.75 : 0.5);
      let idx = 0;
      nodes().forEach((n, i) => {
        if (n.getBoundingClientRect().top <= line) idx = i;
      });
      if (idx !== current) {
        current = idx;
        setActive(idx);
        onChangeRef.current?.(idx);
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    const start = () => {
      if (listening) return;
      listening = true;
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll, { passive: true });
      onScroll();
    };
    const stop = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { rootMargin: "50% 0px" });
    io.observe(root);
    measure();
    return () => {
      io.disconnect();
      stop();
      cancelAnimationFrame(raf);
    };
  }, [uid, breakpoint, steps.length]);

  // Play muted videos in the active step, pause the rest.
  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    media.querySelectorAll<HTMLElement>(`.${uid}-layer`).forEach((layer, i) => {
      layer.querySelectorAll("video").forEach((v) => {
        if (i === active && v.muted) v.play().catch(() => {});
        else if (i !== active) v.pause();
      });
    });
  }, [active, uid]);

  const u = `.${uid}`;
  const ease = "cubic-bezier(0.22, 1, 0.36, 1)";
  const css = `
${u}{display:grid;grid-template-columns:1fr 1fr;column-gap:${gap};align-items:start}
${u}-media{position:sticky;top:${top};height:${mediaHeight};order:${side === "left" ? -1 : 1}}
${u}-frame{position:relative;width:100%;height:100%;overflow:hidden}
${u}-layer{position:absolute;inset:0;transition:opacity ${duration}ms ${ease},transform ${duration}ms ${ease},clip-path ${duration}ms ${ease}}
${u}-layer>img,${u}-layer>video,${u}-layer>picture,${u}-layer>canvas{width:100%;height:100%;object-fit:cover;display:block}
${u}-step{min-height:${stepHeight};display:flex;flex-direction:column;justify-content:center;transition:opacity ${duration * 0.6}ms ease}
${u}-step[data-active="false"]{opacity:${dimInactive}}
${transitionCss(u, transition)}
@media (max-width:${breakpoint - 0.02}px){
${u}{grid-template-columns:1fr}
${u}-media{order:-1;top:0;height:${mobileMediaHeight};z-index:1}
${u}-step{min-height:auto;padding:30vh 0;justify-content:flex-end}
${u}-step:first-of-type{padding-top:10vh}
}
@media (prefers-reduced-motion:reduce){${u}-layer,${u}-step{transition:none!important}}
`;

  return (
    <section ref={rootRef} className={`${uid} ${className}`}>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div className={`${uid}-media`} ref={mediaRef}>
        <div className={`${uid}-frame ${mediaClassName}`}>
          {steps.map((s, i) => (
            <div
              key={i}
              className={`${uid}-layer`}
              data-state={i === active ? "active" : i < active ? "before" : "after"}
              aria-hidden={i !== active}
              style={{ zIndex: i + 1 }}
            >
              {s.props.media}
            </div>
          ))}
        </div>
      </div>
      <div>
        {steps.map((s, i) => (
          <div key={i} className={`${uid}-step ${s.props.className ?? ""}`} data-active={i === active}>
            {s.props.children}
          </div>
        ))}
      </div>
    </section>
  );
}

function transitionCss(u: string, t: NonNullable<ScrollStoryProps["transition"]>) {
  const L = `${u}-layer`;
  switch (t) {
    case "slide":
      return `${L}[data-state=after]{opacity:0;transform:translateY(10%)}${L}[data-state=before]{opacity:0;transform:translateY(-10%)}`;
    case "zoom":
      return `${L}[data-state=after]{opacity:0;transform:scale(1.08)}${L}[data-state=before]{opacity:0;transform:scale(0.96)}`;
    case "clip":
      // Each new layer wipes up over the previous one, which stays underneath.
      return `${L}{clip-path:inset(0)}${L}[data-state=after]{clip-path:inset(100% 0 0 0)}`;
    default:
      return `${L}[data-state=after],${L}[data-state=before]{opacity:0}`;
  }
}
