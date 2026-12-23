import Demo from "../../../components/Demo";
import { DistortText } from "animbits/distort-text";

export default function Page() {
  return (
    <Demo name="DistortText">
      <DistortText className="big" text="Liquid headline" />
      <DistortText className="mid accent" text="Move fast for RGB split" chromatic={2} idleWave={0} />
      <p className="hint">Hover and move the cursor across the text.</p>
    </Demo>
  );
}
