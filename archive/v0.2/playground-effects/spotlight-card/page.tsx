import Demo from "../../../components/Demo";
import { SpotlightCard } from "animbits/spotlight-card";

export default function Page() {
  return (
    <Demo name="SpotlightCard">
      <div className="row">
        {["Fast", "Accessible", "Tiny"].map((t, i) => (
          <SpotlightCard key={t} className="card" color={["#a78bfa", "#22d3ee", "#f472b6"][i]}>
            <h3>{t}</h3>
            <p>Move the cursor over the card: its border and background light up under it.</p>
          </SpotlightCard>
        ))}
      </div>
    </Demo>
  );
}
