"use client";

import { TextDissolve } from "animbits/text-dissolve";
import Link from "next/link";
import { useState } from "react";
import Tag from "./Tag";

export default function Footer() {
  const [copied, setCopied] = useState(false);
  return (
    <footer className="foot zone">
      <Tag names={["TextDissolve"]} />
      <div className="wrap">
        <p className="small muted" style={{ margin: "0 0 8px" }}>Everything that moved on this page is one package.</p>
        <h2 className="display foot-big">
          Built with{" "}
          <span data-cursor="Hover">
            <TextDissolve text="animbits." trigger="hover" glowColor="#f2b705" emberColor="#c2410c" />
          </span>
        </h2>
        <div className="install">
          <span>npm i animbits</span>
          <button
            onClick={() =>
              navigator.clipboard?.writeText("npm i animbits").then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              })
            }
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <div className="foot-links">
          <Link href="/">All components</Link>
          <a href="https://www.npmjs.com/package/animbits">npm</a>
          <a href="https://devjahid.vercel.app/">Made by Jahid Hasan</a>
          <span className="note">Oxbow is fictional. Its projects, numbers and prices were made up to show the components in a real-looking site. MIT license.</span>
        </div>
      </div>
    </footer>
  );
}
