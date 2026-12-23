import BgDemo from "../../../components/BgDemo";
import { Particles } from "animbits/particles";

export default function Page() {
  return <BgDemo name="Particles" bg={<Particles />} title="Particle flow" hint="30,000 particles simulated on the GPU. Move the cursor to stir a vortex." />;
}
