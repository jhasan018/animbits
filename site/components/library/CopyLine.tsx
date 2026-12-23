"use client";

import { useState } from "react";

export default function CopyLine({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="lib-copyline"
      onClick={() =>
        navigator.clipboard?.writeText(code).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        })
      }
      aria-label={`${label}: ${code}`}
    >
      <code>{code}</code>
      <span>{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
