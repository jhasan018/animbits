import { ScrollStep, ScrollStory } from "animbits/scroll-story";
import Tag from "./Tag";

const steps = [
  { when: "Week 1", title: "Listen", img: "/process/moodboard.webp", alt: "Moodboard with turmeric, clay and black swatches", text: "We spent two days at the farm in Bandarban and a morning behind the roaster. The colours came from there: turmeric, raw clay, dark roast." },
  { when: "Week 3", title: "Draw", img: "/process/wordmark.webp", alt: "The nodi wordmark on a construction grid", text: "Forty sketches, four rounds, one wordmark. Every letter is cut from the same circle, and the dot on the i is a coffee bean." },
  { when: "Week 6", title: "Make", img: "/process/packaging.webp", alt: "Nodi coffee bag beside a turmeric-glazed mug", text: "The glaze became the brand. Bags, cups and the café counter all share one yellow and a band of bare clay." },
  { when: "Week 10", title: "Ship", img: "/process/website.webp", alt: "The Nodi online shop in a browser window", text: "A shop that weighs 182 KB before images and sells on a phone in the hills as well as in Gulshan. Launched on a Tuesday, sold out by Friday." },
];

export default function Process() {
  return (
    <section id="process" className="ink section zone" data-minimap-label="Process">
      <Tag names={["ScrollStory"]} />
      <div className="wrap">
        <div className="section-head">
          <h2 className="display h2">How we work</h2>
          <p className="lede muted">One project, Nodi Coffee, from the first farm visit to launch day.</p>
        </div>
        <ScrollStory transition="clip" mediaClassName="story-media" top="12vh" mediaHeight="76vh" stepHeight="80vh">
          {steps.map((s) => (
            <ScrollStep key={s.title} media={<img src={s.img} alt={s.alt} loading="lazy" />} className="step">
              <p className="step-when">{s.when}</p>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </ScrollStep>
          ))}
        </ScrollStory>
      </div>
    </section>
  );
}
