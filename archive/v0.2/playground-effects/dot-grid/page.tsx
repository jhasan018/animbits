import BgDemo from "../../../components/BgDemo";
import { DotGrid } from "animbits/dot-grid";

export default function Page() {
  return <BgDemo name="DotGrid" bg={<DotGrid />} title="Dot grid" hint="Move the cursor over the dots, and click to send a shockwave." />;
}
