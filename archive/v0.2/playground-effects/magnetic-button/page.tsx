import Demo from "../../../components/Demo";
import { MagneticButton } from "animbits/magnetic-button";

export default function Page() {
  return (
    <Demo name="MagneticButton">
      <div style={{ display: "flex", gap: 120, flexWrap: "wrap", justifyContent: "center" }}>
        <MagneticButton>
          <button className="btn">Get started</button>
        </MagneticButton>
        <MagneticButton strength={0.6} radius={140}>
          <a className="btn ghost" href="#">Stronger pull</a>
        </MagneticButton>
      </div>
      <p className="hint">Move the cursor near the buttons.</p>
    </Demo>
  );
}
