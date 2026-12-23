import Demo from "../../../components/Demo";
import { GlitchText } from "animbits/glitch-text";

export default function Page() {
  return (
    <Demo name="GlitchText">
      <GlitchText className="big" text="SIGNAL LOST" />
      <GlitchText className="mid" text="Heavy glitch" intensity={2} frequency={0.6} />
      <GlitchText className="mid" text="Hover to glitch" trigger="hover" />
      <p className="hint">The real text stays in the page: try selecting it.</p>
    </Demo>
  );
}
