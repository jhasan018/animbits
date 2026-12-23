import Demo from "../../../components/Demo";
import { BlobCursor } from "animbits/blob-cursor";

export default function Page() {
  return (
    <Demo name="BlobCursor">
      <BlobCursor color="#ffffff" blendMode="difference" size={56} />
      <div className="big">Gooey blob cursor</div>
      <p className="mid">It inverts what it passes over.</p>
    </Demo>
  );
}
