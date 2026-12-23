"use client";

import { RollingNumber } from "animbits/rolling-number";
import { useState } from "react";
import Tag from "./Tag";

const plans = [
  { name: "Care", usd: 490, text: "For a site that's live and needs looking after.", items: ["Updates and fixes", "Speed and uptime checks", "Two small features a month"] },
  { name: "Studio", usd: 1900, featured: true, text: "A small team on call for a growing brand.", items: ["Design and build sprints", "New pages and campaigns", "Monthly review call"] },
  { name: "Embedded", usd: 5400, text: "Our people inside your product team.", items: ["Designer and engineer, part time", "Design system ownership", "Shared roadmap"] },
];
const BDT_PER_USD = 120;

export default function Pricing() {
  const [yearly, setYearly] = useState(false);
  const [bdt, setBdt] = useState(false);
  return (
    <section id="pricing" className="section zone" data-minimap-label="Pricing">
      <Tag names={["RollingNumber"]} />
      <div className="wrap">
        <div className="section-head">
          <h2 className="display h2">Ways to work with us</h2>
          <p className="lede muted">Monthly retainers, cancel any time. Pay yearly and get two months free.</p>
        </div>
        <div className="toggles">
          <div className="seg" role="group" aria-label="Billing period">
            <button aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
            <button aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly</button>
          </div>
          <div className="seg" role="group" aria-label="Currency">
            <button aria-pressed={!bdt} onClick={() => setBdt(false)}>US dollars</button>
            <button aria-pressed={bdt} onClick={() => setBdt(true)} lang="bn">টাকা</button>
          </div>
        </div>
        <div className="plans">
          {plans.map((p) => {
            const usd = yearly ? p.usd * 10 : p.usd;
            return (
              <div key={p.name} className={`plan${p.featured ? " featured" : ""}`}>
                <h3 className="h3">{p.name}</h3>
                <p className="muted" style={{ margin: 0 }}>{p.text}</p>
                <div>
                  {bdt ? (
                    <RollingNumber
                      className="price price-bn"
                      value={usd * BDT_PER_USD}
                      locale="bn-BD"
                      format={{ style: "currency", currency: "BDT", maximumFractionDigits: 0 }}
                      lineHeight={1.45}
                    />
                  ) : (
                    <RollingNumber className="price" value={usd} format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} lineHeight={1.1} />
                  )}
                  <div className="small muted">{yearly ? "per year" : "per month"}</div>
                </div>
                <ul>{p.items.map((i) => <li key={i}>{i}</li>)}</ul>
                <a className="cta" href="#contact" style={p.featured ? undefined : { background: "#000", color: "#fff" }}>
                  Start with {p.name}
                </a>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
