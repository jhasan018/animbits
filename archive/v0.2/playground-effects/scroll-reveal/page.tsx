import Link from "next/link";
import { ScrollReveal } from "animbits/scroll-reveal";

export default function Page() {
  return (
    <main>
      <nav className="nav"><Link href="/">← all effects</Link> · ScrollReveal</nav>
      <section className="stage"><div className="big">Scroll down ↓</div></section>
      <section className="tall">
        <ScrollReveal><div className="card"><h3>Slides up</h3><p>Fades in from below when it scrolls into view.</p></div></ScrollReveal>
      </section>
      <section className="tall">
        <ScrollReveal direction="left" distance={80}><div className="card"><h3>From the right</h3><p>direction left, distance 80.</p></div></ScrollReveal>
      </section>
      <section className="tall">
        <ScrollReveal className="row" stagger={0.15}>
          <div className="card"><h3>One</h3><p>Staggered children.</p></div>
          <div className="card"><h3>Two</h3><p>Staggered children.</p></div>
          <div className="card"><h3>Three</h3><p>Staggered children.</p></div>
        </ScrollReveal>
      </section>
    </main>
  );
}
