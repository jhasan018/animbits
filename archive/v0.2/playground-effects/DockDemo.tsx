"use client";

import { Dock } from "animbits/dock";

const icons = ["🏠", "📁", "🎨", "🎵", "📷", "✉️", "⚙️", "🗑️"];
const labels = ["Home", "Files", "Design", "Music", "Photos", "Mail", "Settings", "Trash"];

export default function DockDemo() {
  return (
    <Dock
      className="dock"
      itemClassName="tile"
      items={icons.map((icon, i) => ({ icon, label: labels[i], onClick: () => console.log(labels[i]) }))}
    />
  );
}
