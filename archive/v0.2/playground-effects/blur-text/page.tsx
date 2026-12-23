import Demo from "../../../components/Demo";
import { BlurText } from "animbits/blur-text";

export default function Page() {
  return (
    <Demo name="BlurText" below={<BlurText className="mid" text="Letter by letter, out of the fog" splitBy="letters" stagger={0.03} />}>
      <BlurText className="big" text="Sharpen into focus, one word at a time" />
    </Demo>
  );
}
