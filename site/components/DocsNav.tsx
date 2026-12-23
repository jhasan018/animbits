"use client";

import { useEffect, useState } from "react";
import { docs, groups } from "@/lib/docs";

export default function DocsNav() {
  const [active, setActive] = useState("install");
  useEffect(() => {
    const ids = ["install", ...docs.map((d) => d.id), "utilities"];
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const onScroll = () => {
      let cur = ids[0];
      for (const el of els) if (el.getBoundingClientRect().top < window.innerHeight * 0.3) cur = el.id;
      setActive(cur);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const link = (id: string, name: string) => (
    <li key={id}>
      <a href={`#${id}`} aria-current={active === id ? "true" : undefined}>{name}</a>
    </li>
  );
  return (
    <nav className="docs-nav" aria-label="Components">
      <p>Start</p>
      <ul>{link("install", "Install")}</ul>
      {groups.map((g) => (
        <div key={g}>
          <p>{g}</p>
          <ul>{docs.filter((d) => d.group === g).map((d) => link(d.id, d.name))}</ul>
        </div>
      ))}
      <p>More</p>
      <ul>{link("utilities", "Utilities")}</ul>
    </nav>
  );
}
