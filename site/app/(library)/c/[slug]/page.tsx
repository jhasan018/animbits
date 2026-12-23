import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TransitionLink } from "animbits/page-transition";
import Code from "@/components/Code";
import CopyLine from "@/components/library/CopyLine";
import PreviewFrame from "@/components/library/PreviewFrame";
import { docs, groups, short } from "@/lib/catalog";

export function generateStaticParams() {
  return docs.map((d) => ({ slug: d.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = docs.find((x) => x.id === slug);
  return d ? { title: `${d.name} · animbits`, description: short(d) } : {};
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const i = docs.findIndex((x) => x.id === slug);
  if (i < 0) notFound();
  const d = docs[i];
  const prev = docs[(i - 1 + docs.length) % docs.length];
  const next = docs[(i + 1) % docs.length];
  const importName = d.id === "fly-to-cart" ? "flyToCart, CartBadge" : d.id === "scroll-story" ? "ScrollStory, ScrollStep" : d.id === "scroll-timeline" ? "ScrollTimeline, Milestone" : d.id === "page-transition" ? "PageTransition, TransitionLink, Morph" : d.name;

  return (
    <div className="lib-doc">
      <nav className="lib-side" aria-label="All components">
        {groups.map((g) => (
          <div key={g}>
            <p>{g}</p>
            <ul>
              {docs.filter((x) => x.group === g).map((x) => (
                <li key={x.id}>
                  <TransitionLink href={`/c/${x.id}`} aria-current={x.id === d.id ? "page" : undefined}>{x.name}</TransitionLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <main className="lib-main">
        <p className="lib-crumb">
          <TransitionLink href="/">Components</TransitionLink> <span aria-hidden="true">/</span> {d.group}
        </p>
        <h1 className="lib-h1">{d.name}</h1>
        <p className="lib-lead">{d.summary}</p>
        <div className="lib-copies">
          <CopyLine code={d.group === "Maps" ? "npm i animbits maplibre-gl" : "npm i animbits"} label="Install" />
          <CopyLine code={`import { ${importName} } from "${d.path}";`} label="Import" />
        </div>
        <PreviewFrame id={d.id} name={d.name} />
        {d.seeIt ? (
          <p className="lib-seeit">
            In a real site: <a href={d.seeIt.href}>{d.seeIt.label}</a>
          </p>
        ) : null}
        <h2 className="lib-h2">Usage</h2>
        <Code code={d.example} />
        {d.notes?.map((n) => <p key={n} className="lib-note">{n}</p>)}
        <h2 className="lib-h2">Props</h2>
        <div className="lib-props-wrap">
          <table className="lib-props">
            <thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>What it does</th></tr></thead>
            <tbody>
              {d.props.map(([n, t, def, desc]) => (
                <tr key={n}><td><code>{n}</code></td><td><code>{t}</code></td><td>{def ? <code>{def}</code> : null}</td><td>{desc}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="lib-note">Every component cleans up after itself, pauses off-screen, respects reduced motion and keeps real text for screen readers.</p>
        <nav className="lib-pn" aria-label="Previous and next component">
          <TransitionLink href={`/c/${prev.id}`} transition="slide"><small>Previous</small>{prev.name}</TransitionLink>
          <TransitionLink href={`/c/${next.id}`} transition="slide"><small>Next</small>{next.name}</TransitionLink>
        </nav>
      </main>
    </div>
  );
}
