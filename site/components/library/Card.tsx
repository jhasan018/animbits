"use client";

import { TransitionLink } from "animbits/page-transition";
import { VideoScrubCard } from "animbits/video-scrub-card";
import { morphName } from "animbits/utils";
import { media, short, type Doc } from "@/lib/catalog";

export default function Card({ d }: { d: Doc }) {
  const m = media(d.id);
  return (
    <li className="lib-card" style={{ viewTransitionName: morphName(`li-${d.id}`) }}>
      <TransitionLink href={`/c/${d.id}`} className="lib-card-link">
        <VideoScrubCard
          src={m.video}
          poster={m.poster}
          alt=""
          mode="play"
          className="lib-card-media"
          style={{ viewTransitionName: morphName(`frame-${d.id}`) }}
        />
        <span className="lib-card-meta">
          <span className="lib-card-name">{d.name}</span>
          <span className="lib-card-group">{d.group}</span>
        </span>
        <span className="lib-card-desc">{short(d)}</span>
      </TransitionLink>
    </li>
  );
}
