import Demo from "../../../components/Demo";
import { GlassLens } from "animbits/glass-lens";

export default function Page() {
  return (
    <Demo name="GlassLens">
      <GlassLens className="frame" src="/demo-poster.jpg" alt="Checkerboard poster with the word GLASS" />
      <GlassLens className="frame" src="/demo-landscape.jpg" alt="Sunset over layered purple hills" shape="pill" size={140} dispersion={0.25} />
      <p className="hint">Hover to move the lens. Left alone, it drifts on its own.</p>
    </Demo>
  );
}
