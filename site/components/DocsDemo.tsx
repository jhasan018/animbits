"use client";

import { LiquidChrome } from "animbits/liquid-chrome";
import { StackedCards } from "animbits/stacked-cards";

const covers = ["nodi", "jamdani", "nightbus", "shapla", "sobuj", "padma"];

export default function DocsDemo({ id }: { id: string }) {
  if (id === "liquid-chrome")
    return (
      <div className="docs-demo" style={{ height: 380 }}>
        <LiquidChrome tint="#f2b705" background="#000" />
      </div>
    );
  if (id === "stacked-cards")
    return (
      <div className="docs-demo" style={{ height: 480, display: "grid", placeItems: "center", background: "#f3f1ec" }} data-cursor="Drag">
        <StackedCards width={300} height={380} label="Project covers">
          {covers.map((c) => (
            <img key={c} src={`/work/${c}.webp`} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }} draggable={false} />
          ))}
        </StackedCards>
      </div>
    );
  return null;
}
