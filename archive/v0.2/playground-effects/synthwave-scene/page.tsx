import BgDemo from "../../../components/BgDemo";
import { SynthwaveScene } from "animbits/synthwave-scene";

export default function Page() {
  return <BgDemo name="SynthwaveScene" background="#06010f" bg={<SynthwaveScene />} title="Outrun" hint="Move the cursor to steer the view." />;
}
