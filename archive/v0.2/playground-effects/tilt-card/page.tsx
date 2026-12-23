import Demo from "../../../components/Demo";
import { TiltCard } from "animbits/tilt-card";

export default function Page() {
  return (
    <Demo name="TiltCard">
      <div className="row">
        <TiltCard className="card">
          <h3>Tilt me</h3>
          <p>The card leans toward the cursor and a soft glare follows it.</p>
        </TiltCard>
        <TiltCard className="card" maxTilt={20} scale={1.06} style={{ background: "linear-gradient(135deg, #4f46e5, #9333ea)" }}>
          <h3>More dramatic</h3>
          <p>maxTilt 20, scale 1.06.</p>
        </TiltCard>
      </div>
    </Demo>
  );
}
