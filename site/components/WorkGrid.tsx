import { Morph, TransitionLink } from "animbits/page-transition";
import { morphName } from "animbits/utils";
import { PixelReveal } from "animbits/pixel-reveal";
import { projects } from "@/lib/work";
import Tag from "./Tag";

export default function WorkGrid() {
  return (
    <section id="work" className="section zone" data-minimap-label="Work">
      <Tag names={["PixelReveal", "PageTransition", "Morph", "ContextCursor"]} />
      <div className="wrap">
        <div className="section-head">
          <h2 className="display h2">Selected work</h2>
          <p className="lede muted">Six projects from the last four years. Open one: the picture travels with you.</p>
        </div>
        <ul className="work">
          {projects.map((p) => (
            <li key={p.slug}>
              <TransitionLink href={`/demo/work/${p.slug}`} data-cursor="View">
                <div className="thumb">
                  <PixelReveal src={p.image} alt="" loading="lazy" style={{ viewTransitionName: morphName(`img-${p.slug}`) }} />
                </div>
                <div className="cap">
                  <Morph as="h3" name={`title-${p.slug}`} lang={p.lang}>
                    {p.title}
                  </Morph>
                  <span className="small muted">{p.year}</span>
                </div>
                <p className="small muted" style={{ margin: "4px 0 0" }}>{p.kind}</p>
              </TransitionLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
