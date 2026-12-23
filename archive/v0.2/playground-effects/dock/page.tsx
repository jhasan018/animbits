import Demo from "../../../components/Demo";
import DockDemo from "../../../components/DockDemo";

export default function Page() {
  return (
    <Demo name="Dock">
      <div style={{ height: 160 }} />
      <DockDemo />
      <p className="hint">Move the cursor along the dock.</p>
    </Demo>
  );
}
