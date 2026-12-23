import Demo from "../../../components/Demo";
import { galleryItems } from "../../../components/gallery";
import { CoverFlow } from "animbits/cover-flow";

export default function Page() {
  return (
    <Demo name="CoverFlow">
      <div style={{ width: "min(1100px, 96vw)" }}>
        <CoverFlow initialIndex={3}>
          {galleryItems.map((item) => (
            <div key={item.src} className="cf-card">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.src} alt={item.alt} />
              </div>
          ))}
        </CoverFlow>
      </div>
      <p className="hint">Drag, click a side card, or use the arrow keys.</p>
    </Demo>
  );
}
