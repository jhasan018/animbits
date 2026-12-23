import Demo from "../../../components/Demo";
import { ClickSpark } from "animbits/click-spark";

export default function Page() {
  return (
    <Demo name="ClickSpark">
      <ClickSpark color="#fde047" />
      <div className="big">Click anywhere</div>
      <button className="btn">Buttons still work</button>
    </Demo>
  );
}
