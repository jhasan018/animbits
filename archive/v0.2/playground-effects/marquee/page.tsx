import Demo from "../../../components/Demo";
import { Marquee } from "animbits/marquee";

const items = ["Next.js", "React", "TypeScript", "WebGL", "Canvas", "three.js", "CSS", "Accessibility"];

export default function Page() {
  return (
    <Demo name="Marquee">
      <div style={{ width: "min(1000px, 92vw)", display: "grid", gap: 24 }}>
        <Marquee>
          {items.map((t) => (
            <span key={t} className="pill">{t}</span>
          ))}
        </Marquee>
        <Marquee direction="right" speed={30} gap={48}>
          {items.map((t) => (
            <span key={t} className="mid" style={{ opacity: 0.6 }}>{t}</span>
          ))}
        </Marquee>
      </div>
      <p className="hint">Hover a row to pause it.</p>
    </Demo>
  );
}
