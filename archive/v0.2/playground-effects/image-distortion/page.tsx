import Demo from "../../../components/Demo";
import { ImageDistortion } from "animbits/image-distortion";

export default function Page() {
  return (
    <Demo name="ImageDistortion">
      <ImageDistortion className="frame" src="/demo-landscape.jpg" alt="Sunset over layered purple hills" />
      <p className="hint">Drag the cursor across the image: it smears like liquid, then settles.</p>
    </Demo>
  );
}
