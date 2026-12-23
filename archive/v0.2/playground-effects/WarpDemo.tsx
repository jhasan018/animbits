"use client";

import { useState } from "react";
import { Starfield } from "animbits/starfield";

export default function WarpDemo() {
  const [warp, setWarp] = useState(false);
  return (
    <>
      <Starfield speed={warp ? 8 : 1} />
      <button
        className="btn"
        style={{ position: "absolute", bottom: 48, left: "50%", transform: "translateX(-50%)" }}
        onPointerEnter={() => setWarp(true)}
        onPointerLeave={() => setWarp(false)}
        onClick={() => setWarp((w) => !w)}
      >
        Hover for warp speed
      </button>
    </>
  );
}
