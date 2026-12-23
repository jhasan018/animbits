import Demo from "../../../components/Demo";
import { ScrambleText } from "animbits/scramble-text";

export default function Page() {
  return (
    <Demo name="ScrambleText" below={<ScrambleText className="mid" text="Decrypted on scroll, random order" revealOrder="random" />}>
      <ScrambleText className="big" text="ACCESS GRANTED" />
      <ScrambleText className="mid" text="Hover me to decrypt again" trigger="hover" />
      <p className="hint">The second line scrambles on hover.</p>
    </Demo>
  );
}
