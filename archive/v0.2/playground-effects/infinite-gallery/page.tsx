import Link from "next/link";
import { galleryItems } from "../../../components/gallery";
import { InfiniteGallery } from "animbits/infinite-gallery";

export default function Page() {
  return (
    <main>
      <nav className="nav"><Link href="/">← all effects</Link> · InfiniteGallery</nav>
      <InfiniteGallery items={galleryItems} captureWheel />
    </main>
  );
}
