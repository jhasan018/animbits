import Demo from "../../../components/Demo";
import { CursorTrail } from "animbits/cursor-trail";

export default function Page() {
  return (
    <Demo name="CursorTrail">
      <CursorTrail />
      <div className="big">Move the cursor around</div>
    </Demo>
  );
}
