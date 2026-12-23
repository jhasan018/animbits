import Demo from "../../../components/Demo";
import { GradientText } from "animbits/gradient-text";

export default function Page() {
  return (
    <Demo name="GradientText">
      <GradientText className="big" text="Flowing gradient fill" />
      <GradientText className="mid" text="Two tones, other way" colors={["#22d3ee", "#a78bfa"]} direction="right" duration={3} />
    </Demo>
  );
}
