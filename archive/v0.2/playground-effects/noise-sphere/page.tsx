import BgDemo from "../../../components/BgDemo";
import { NoiseSphere } from "animbits/noise-sphere";

export default function Page() {
  return <BgDemo name="NoiseSphere" background="#05030c" bg={<NoiseSphere />} title="" hint="Bring the cursor close to agitate it." />;
}
