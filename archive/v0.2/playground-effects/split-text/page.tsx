import Demo from "../../../components/Demo";
import { SplitText } from "animbits/split-text";

export default function Page() {
  return (
    <Demo name="SplitText" below={<SplitText className="big" text="Words slide in too" splitBy="words" stagger={0.1} />}>
      <SplitText className="big" text="Letters rise into place" />
    </Demo>
  );
}
