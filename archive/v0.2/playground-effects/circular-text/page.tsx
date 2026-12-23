import Demo from "../../../components/Demo";
import { CircularText } from "animbits/circular-text";

export default function Page() {
  return (
    <Demo name="CircularText">
      <CircularText text="NEXT • MOTION • EFFECTS • " size={280} className="circle-demo">
        <span style={{ fontSize: 40 }}>★</span>
      </CircularText>
      <CircularText text="hover to spin faster · " size={160} duration={12} direction="counterclockwise" hoverSpeed={6} />
      <p className="hint">Hover a ring to speed it up.</p>
    </Demo>
  );
}
