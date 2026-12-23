"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";

export default function CopyLine({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="lib-copyline"
      onClick={() => {
        track("Copy", { what: label, page: location.pathname });
        return navigator.clipboard?.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        });
      }}
      aria-label={`${label}: ${code}`}
    >
      <code>{code}</code>
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
