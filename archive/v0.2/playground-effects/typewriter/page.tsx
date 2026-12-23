import Demo from "../../../components/Demo";
import { Typewriter } from "animbits/typewriter";

export default function Page() {
  return (
    <Demo name="Typewriter" below={<Typewriter className="mid" text="Typed once when scrolled into view." loop={false} caretChar="_" />}>
      <div className="big">
        I build <Typewriter className="accent" text={["websites", "web apps", "animations", "ERP systems"]} />
      </div>
    </Demo>
  );
}
