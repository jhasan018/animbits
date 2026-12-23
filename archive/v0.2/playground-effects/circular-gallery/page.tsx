import Demo from "../../../components/Demo";
import { galleryItems } from "../../../components/gallery";
import { CircularGallery } from "animbits/circular-gallery";

export default function Page() {
  return (
    <Demo name="CircularGallery">
      <div style={{ width: "100vw" }}>
        <CircularGallery items={galleryItems} height={520} />
      </div>
      <p className="hint">Drag sideways, swipe with a trackpad, or focus it and use the arrow keys.</p>
    </Demo>
  );
}
