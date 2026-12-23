import Demo from "../../../components/Demo";
import { RotatingWords } from "animbits/rotating-words";

export default function Page() {
  return (
    <Demo name="RotatingWords">
      <RotatingWords className="big" before="Make it" words={["fast", "beautiful", "accessible", "fun"]} after="today." wordClassName="accent" />
      <RotatingWords className="mid" before="Fixed width:" words={["one", "three", "seventeen"]} animateWidth={false} interval={1500} />
    </Demo>
  );
}
