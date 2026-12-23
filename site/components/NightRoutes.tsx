import { RouteMap } from "animbits/route-map";
import Tag from "./Tag";

/** A schematic night-bus map. Positions are diagrammatic, not geographic. */
export default function NightRoutes() {
  return (
    <section className="routes zone" aria-label="The night routes">
      <Tag names={["RouteMap"]} />
      <h2 className="display" style={{ fontSize: "clamp(44px, 6vw, 88px)", margin: "0 0 12px" }}>Seven routes, one colour each</h2>
      <p className="muted" style={{ margin: "0 0 32px", maxWidth: "50ch" }}>The route map from the posters. Four of the seven routes are shown; the map is a diagram, not to scale.</p>
      <RouteMap
        title="Night bus routes across Dhaka"
        width={1000}
        height={640}
        lineWidth={7}
        stopColor="#fff"
        labelColor="#fff"
        map={
          <>
            <rect width="1000" height="640" fill="#0e0e12" />
            <path d="M-20 590 C 200 550 380 640 560 600 S 880 520 1020 560" stroke="#18263d" strokeWidth="52" fill="none" />
            <g stroke="#1f1f27" strokeWidth="8" fill="none" strokeLinecap="round">
              <path d="M150 -10 L190 650" /><path d="M430 -10 L460 650" /><path d="M720 -10 L660 650" /><path d="M-10 190 L1010 150" /><path d="M-10 410 L1010 380" />
            </g>
          </>
        }
        stops={[
          { id: "uttara", label: "Uttara", x: 650, y: 60 },
          { id: "mirpur", label: "Mirpur 10", x: 320, y: 170, labelSide: "left" },
          { id: "gulshan", label: "Gulshan", x: 780, y: 260 },
          { id: "farmgate", label: "Farmgate", x: 500, y: 330, labelSide: "left" },
          { id: "dhanmondi", label: "Dhanmondi", x: 360, y: 440, labelSide: "left" },
          { id: "motijheel", label: "Motijheel", x: 700, y: 470 },
          { id: "jatrabari", label: "Jatrabari", x: 880, y: 540, labelSide: "top" },
          { id: "sadarghat", label: "সদরঘাট", x: 560, y: 580, labelSide: "bottom" },
        ]}
        routes={[
          { name: "N1, every 20 minutes", stops: ["uttara", "gulshan", "farmgate", "dhanmondi"], color: "#f2b705" },
          { name: "N3, every 20 minutes", stops: ["mirpur", "farmgate", "motijheel", "jatrabari"], color: "#ef476f" },
          { name: "N5, every 30 minutes", stops: ["uttara", "mirpur", "dhanmondi", "sadarghat"], color: "#7b8cff" },
          { name: "N7, every 30 minutes", stops: ["gulshan", "motijheel", "sadarghat"], color: "#3fd0b6", dashed: true },
        ]}
        className="routes-map"
      />
    </section>
  );
}
