import BgDemo from "../../../components/BgDemo";
import { Metaballs } from "animbits/metaballs";

export default function Page() {
  return <BgDemo name="Metaballs" bg={<Metaballs />} title="Metaballs" hint="A blob follows your cursor and merges with the others." />;
}
