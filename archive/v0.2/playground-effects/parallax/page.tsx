import Link from "next/link";
import { Parallax } from "animbits/parallax";

export default function Page() {
  return (
    <main>
      <nav className="nav"><Link href="/">← all effects</Link> · Parallax</nav>
      <section className="stage"><div className="big">Scroll down ↓</div></section>
      <section style={{ height: "150vh", display: "flex", justifyContent: "center", alignItems: "center", gap: 48 }}>
        <Parallax speed={0.5}><div className="card"><h3>speed 0.5</h3><p>Far away: moves slowest.</p></div></Parallax>
        <Parallax speed={0}><div className="card"><h3>speed 0</h3><p>Normal scrolling.</p></div></Parallax>
        <Parallax speed={-0.3}><div className="card"><h3>speed -0.3</h3><p>Close: moves faster.</p></div></Parallax>
      </section>
      <section className="stage"><p className="hint">End</p></section>
    </main>
  );
}
