import Demo from "../../../components/Demo";
import { ShinyText } from "animbits/shiny-text";

export default function Page() {
  return (
    <Demo name="ShinyText">
      <ShinyText className="big" text="Polished chrome" />
      <ShinyText className="mid" text="Gold sheen, faster" color="#a16207" shineColor="#fef08a" duration={1.4} pause={0.4} holographic={false} />
      <ShinyText className="big" text="HOLOGRAPHIC" color="#d4d4d8" holoIntensity={0.8} />
      <p className="hint">Move the cursor: the foil shifts like a tilted card.</p>
    </Demo>
  );
}
