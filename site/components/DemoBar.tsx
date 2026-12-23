"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const KEY = "animbits-show-components";

export default function DemoBar() {
  const [show, setShow] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY) === "1") setShow(true);
    } catch {}
  }, []);
  useEffect(() => {
    const html = document.documentElement;
    if (show) html.setAttribute("data-show", "");
    else html.removeAttribute("data-show");
    try {
      sessionStorage.setItem(KEY, show ? "1" : "0");
    } catch {}
  }, [show]);

  const replay = () => {
    try {
      sessionStorage.removeItem("animbits-preloaded");
    } catch {}
    window.location.href = "/demo";
  };

  return (
    <div className="demobar">
      <p>
        <span className="only-wide">Oxbow is a made-up studio. Everything that moves on this page is </span>
        <b>animbits</b>
        
      </p>
      <button className="switch" role="switch" aria-checked={show} onClick={() => setShow((v) => !v)}>
        <span className="track" aria-hidden="true" />
        Show components
      </button>
      {show ? (
        <button className="switch only-wide" onClick={replay}>
          Replay preloader
        </button>
      ) : null}
      <Link href="/">All components</Link>
      <button
        className="bar-copy only-wide"
        onClick={() => {
          navigator.clipboard?.writeText("npm i animbits").then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          });
        }}
        aria-label="Copy the install command"
      >
        {copied ? "Copied" : "npm i animbits"}
      </button>
    </div>
  );
}
