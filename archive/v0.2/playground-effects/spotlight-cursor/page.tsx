import Demo from "../../../components/Demo";
import { SpotlightCursor } from "animbits/spotlight-cursor";

export default function Page() {
  return (
    <Demo name="SpotlightCursor">
      <div className="dark-panel">
        <SpotlightCursor color="#a78bfa" intensity={0.35} />
        <div className="mid">Glow follows the cursor</div>
      </div>
      <div className="dark-panel" style={{ background: "#1e1b4b" }}>
        <SpotlightCursor mode="flashlight" size={260} />
        <div className="mid">Flashlight mode</div>
      </div>
    </Demo>
  );
}
