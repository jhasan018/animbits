import BgDemo from "../../../components/BgDemo";
import WarpDemo from "../../../components/WarpDemo";

export default function Page() {
  return <BgDemo name="Starfield" background="#000" bg={<WarpDemo />} title="Starfield" />;
}
