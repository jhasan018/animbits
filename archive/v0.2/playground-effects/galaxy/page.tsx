import BgDemo from "../../../components/BgDemo";
import { Galaxy } from "animbits/galaxy";

export default function Page() {
  return <BgDemo name="Galaxy" background="#03020a" bg={<Galaxy />} title="Galaxy" hint="120,000 stars, all animated on the GPU." />;
}
