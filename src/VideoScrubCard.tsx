"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

type VideoScrubCardProps = {
  /** The video (short, muted, with frequent keyframes so seeking is smooth). */
  src: string;
  /** Image shown until the card is hovered, and while the video loads. */
  poster: string;
  /** Description for screen readers. */
  alt: string;
  /** "scrub": moving sideways picks the moment. "play": plays from the start while hovered. */
  mode?: "scrub" | "play";
  /** On touch screens, play muted while the card is mostly on screen. */
  playInViewOnTouch?: boolean;
  /** Show a thin progress bar while previewing. */
  progress?: boolean;
  /** Content laid over the card, such as a title. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

const CSS = `
.ab-vsc{position:relative;overflow:hidden;isolation:isolate}
.ab-vsc>img,.ab-vsc>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.ab-vsc>video{opacity:0;transition:opacity .25s}
.ab-vsc[data-live]>video{opacity:1}
.ab-vsc .ab-vsc-bar{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(255,255,255,.25);opacity:0;transition:opacity .2s;z-index:2}
.ab-vsc[data-live] .ab-vsc-bar{opacity:1}
.ab-vsc .ab-vsc-bar>i{position:absolute;inset:0;background:var(--ab-vsc-c,#fff);transform-origin:0 50%;transform:scaleX(0)}
.ab-vsc .ab-vsc-over{position:relative;z-index:1;height:100%}
@media (prefers-reduced-motion:reduce){.ab-vsc>video{transition:none}}
`;

/**
 * A card that previews its video on hover. In "scrub" mode, moving the pointer sideways picks the moment,
 * like scrubbing a timeline. Give it a size (width and aspect-ratio or height) with className or style.
 */
export default function VideoScrubCard({
  src,
  poster,
  alt,
  mode = "scrub",
  playInViewOnTouch = true,
  progress = true,
  children,
  className = "",
  style,
}: VideoScrubCardProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const video = videoRef.current;
    if (!root || !video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const touchOnly = window.matchMedia("(hover: none)").matches;
    let target = 0; // 0–1
    let raf = 0;
    let seeking = false;
    let inside = false;

    const load = () => {
      if (video.preload !== "auto") {
        video.preload = "auto";
        video.load();
      }
    };
    const showBar = (p: number) => {
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`;
    };
    // Seek to the latest target, one seek at a time, so fast pointer moves don't queue up.
    const seek = () => {
      raf = 0;
      if (!video.duration || seeking) return;
      const t = target * Math.max(0, video.duration - 0.05);
      if (Math.abs(video.currentTime - t) < 0.02) return;
      seeking = true;
      const v = video as HTMLVideoElement & { fastSeek?: (t: number) => void };
      if (v.fastSeek && Math.abs(video.currentTime - t) > 1) v.fastSeek(t);
      else video.currentTime = t;
    };
    const onSeeked = () => {
      seeking = false;
      if (inside) seek();
    };
    const onTime = () => {
      if (mode === "play" || touchOnly) showBar(video.duration ? video.currentTime / video.duration : 0);
    };
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("timeupdate", onTime);
    const onMeta = () => inside && seek();
    video.addEventListener("loadedmetadata", onMeta);

    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      inside = true;
      load();
      root.setAttribute("data-live", "");
      if (mode === "play") {
        video.currentTime = 0;
        video.play().catch(() => {});
      } else move(e);
    };
    const move = (e: PointerEvent) => {
      if (!inside || mode !== "scrub") return;
      const r = root.getBoundingClientRect();
      target = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      showBar(target);
      if (!raf) raf = requestAnimationFrame(seek);
    };
    const leave = () => {
      inside = false;
      root.removeAttribute("data-live");
      video.pause();
    };
    // Keyboard users: focusing the card (or a link inside it) plays the preview.
    const focusIn = () => {
      if (reduced) return;
      load();
      root.setAttribute("data-live", "");
      video.play().catch(() => {});
    };
    root.addEventListener("pointerenter", enter);
    root.addEventListener("pointermove", move);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("focusin", focusIn);
    root.addEventListener("focusout", leave);

    let io: IntersectionObserver | null = null;
    if (touchOnly && playInViewOnTouch && !reduced) {
      io = new IntersectionObserver(
        ([e]) => {
          if (e.intersectionRatio >= 0.6) {
            load();
            root.setAttribute("data-live", "");
            video.play().catch(() => {});
          } else {
            root.removeAttribute("data-live");
            video.pause();
          }
        },
        { threshold: [0, 0.6] }
      );
      io.observe(root);
    }
    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("loadedmetadata", onMeta);
      root.removeEventListener("pointerenter", enter);
      root.removeEventListener("pointermove", move);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("focusin", focusIn);
      root.removeEventListener("focusout", leave);
      video.pause();
    };
  }, [src, mode, playInViewOnTouch]);

  return (
    <div ref={rootRef} className={`ab-vsc ${className}`} style={style}>
      <style href="animbits-video-scrub-card" precedence="animbits">
        {CSS}
      </style>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={poster} alt={alt} />
      <video ref={videoRef} src={src} muted playsInline loop={mode === "play"} preload="none" aria-hidden="true" tabIndex={-1} />
      {progress ? (
        <span className="ab-vsc-bar" aria-hidden="true">
          <i ref={barRef} />
        </span>
      ) : null}
      {children ? <div className="ab-vsc-over">{children}</div> : null}
    </div>
  );
}
