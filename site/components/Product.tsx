"use client";

import { FrameScrub } from "animbits/frame-scrub";
import { useRef } from "react";
import Tag from "./Tag";

const pad = (i: number) => String(i + 1).padStart(3, "0");
const callouts = [
  { title: "The Field Mug", text: "Made with Nodi for their cafés. Scroll to turn it." },
  { title: "Dipped by hand", text: "Every mug is dipped once in turmeric glaze, so no two drip lines match." },
  { title: "Bare clay foot", text: "The unglazed base stays cool on the table and grips a wet saucer." },
  { title: "350 ml", text: "The size of a long morning. Rendered as 120 frames, 60 smaller ones on phones." },
];

export default function Product() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section id="mug" className="ink product zone" aria-label="Product: the Field Mug" data-minimap-label="Field Mug">
      <Tag names={["FrameScrub"]} />
      <FrameScrub
        src={(i) => `/frames/mug/desktop/${pad(i)}.webp`}
        count={120}
        mobile={{ src: (i) => `/frames/mug/mobile/${pad(i)}.webp`, count: 60 }}
        scrollLength="320vh"
        background="#000"
        alt="A turmeric-glazed mug turning, seen from the side and then from above"
        onProgress={(p) => {
          const el = ref.current;
          if (el) el.dataset.step = String(Math.min(3, Math.floor(p * 4)));
        }}
      >
        <div className="callouts" ref={ref} data-step="0">
          {callouts.map((c) => (
            <div className="callout" key={c.title}>
              <h3>{c.title}</h3>
              <p>{c.text}</p>
            </div>
          ))}
        </div>
        <div className="progress" aria-hidden="true" />
      </FrameScrub>
    </section>
  );
}
