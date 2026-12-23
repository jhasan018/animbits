import Demo from "../../../components/Demo";
import { BorderBeam } from "animbits/border-beam";

export default function Page() {
  return (
    <Demo name="BorderBeam">
      <div className="row">
        <div className="card" style={{ position: "relative" }}>
          <BorderBeam />
          <h3>Border beam</h3>
          <p>A light travels around the card's edge.</p>
        </div>
        <div className="card" style={{ position: "relative" }}>
          <BorderBeam color="#22d3ee" colorTo="#a78bfa" duration={4} length={120} borderWidth={2} reverse />
          <h3>Two colors, reversed</h3>
          <p>colorTo, length 120, reverse.</p>
        </div>
      </div>
    </Demo>
  );
}
