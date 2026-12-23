import BgDemo from "../../../components/BgDemo";
import { GridDistortion } from "animbits/grid-distortion";

export default function Page() {
  return <BgDemo name="GridDistortion" background="#07010f" bg={<GridDistortion />} title="Grid distortion" hint="Move the cursor over the floor to make a ripple." />;
}
