"use client";

import { CartBadge, flyToCart } from "animbits/fly-to-cart";
import { Product360 } from "animbits/product-360";
import { SwatchMorph } from "animbits/swatch-morph";
import { useRef, useState } from "react";
import Tag from "./Tag";

const pad = (i: number) => String(i + 1).padStart(2, "0");
const glazes = [
  { name: "Turmeric", color: "#F2B705", image: "/glaze/turmeric.webp" },
  { name: "Indigo", color: "#1B2A63", image: "/glaze/indigo.webp" },
  { name: "Sage", color: "#8FA889", image: "/glaze/sage.webp" },
  { name: "Charcoal", color: "#2C2C2E", image: "/glaze/charcoal.webp" },
];

/** A working slice of the shop we built for Nodi: spin the mug, add it to the cart. */
export default function ShopDemo() {
  const cartRef = useRef<HTMLSpanElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const glazeRef = useRef<HTMLDivElement>(null);
  const [glaze, setGlaze] = useState("Turmeric");
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const add = async (source: "spin" | "glaze" = "spin") => {
    if (busy) return;
    setBusy(true);
    const from = source === "spin" ? viewerRef.current?.querySelector("canvas") : glazeRef.current?.querySelector(".ab-sw-stage img");
    if (from && cartRef.current) await flyToCart({ from, to: cartRef.current, duration: 800 });
    setCount((n) => n + 1);
    setBusy(false);
  };
  return (
    <section className="shop zone" aria-label="Try the shop we built">
      <Tag names={["Product360", "FlyToCart", "SwatchMorph"]} />
      <h2 className="display" style={{ fontSize: "clamp(44px, 6vw, 88px)", margin: "0 0 12px" }}>Try the shop we built</h2>
      <p className="muted" style={{ margin: "0 0 32px", maxWidth: "52ch" }}>A working slice of nodi.coffee. Spin the mug, then add it to the cart.</p>
      <div className="shop-frame">
        <div className="shop-bar">
          <span className="shop-logo">nodi</span>
          <span className="small muted shop-links">Beans &nbsp; Cafés &nbsp; Story</span>
          <CartBadge ref={cartRef} count={count} color="#f2b705" textColor="#000" />
        </div>
        <div className="shop-body">
          <div ref={viewerRef} className="shop-viewer">
            <Product360 src={(i) => `/spin/mug/${pad(i)}.webp`} count={48} alt="Field Mug with turmeric glaze and a bare clay foot" style={{ aspectRatio: "1" }} />
          </div>
          <div className="shop-info">
            <p className="small muted" style={{ margin: 0 }}>Ceramics</p>
            <h3 className="display" style={{ fontSize: "clamp(40px, 4.6vw, 64px)", margin: "4px 0 12px" }}>Field Mug</h3>
            <p style={{ margin: "0 0 20px" }}>Dipped once in turmeric glaze, so no two drip lines match. Raw clay foot. 350 ml.</p>
            <p className="shop-price" lang="bn">১,৪৫০৳</p>
            <button className="cta" onClick={() => add("spin")} aria-disabled={busy}>Add to cart</button>
            <p className="small muted" style={{ marginTop: 16 }}>Demo only: nothing is sold.</p>
          </div>
        </div>
        <div className="shop-body shop-glazes">
          <div ref={glazeRef}>
            <SwatchMorph options={glazes} alt="Field Mug" value={glaze} onChange={setGlaze} style={{ background: "#ebe6de", borderRadius: 8 }} legend="Glaze" />
          </div>
          <div className="shop-info">
            <p className="small muted" style={{ margin: 0 }}>Four glazes</p>
            <h3 className="display" style={{ fontSize: "clamp(36px, 4vw, 56px)", margin: "4px 0 12px" }}>Field Mug, {glaze}</h3>
            <p style={{ margin: "0 0 20px" }}>Same clay, same shape, four colors mixed at the studio in Mirpur.</p>
            <button className="cta" onClick={() => add("glaze")} aria-disabled={busy} style={{ background: "#000", color: "#fff" }}>Add {glaze} to cart</button>
          </div>
        </div>
      </div>
    </section>
  );
}
