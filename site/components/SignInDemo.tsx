"use client";

import { OTPInput } from "animbits/otp-input";
import { useState } from "react";
import Tag from "./Tag";

const CODE = "482913";

/** The sign-in step of the Shapla app: a one-time code arrives by SMS. */
export default function SignInDemo() {
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<"idle" | "error" | "success">("idle");
  return (
    <section className="signin zone" aria-label="Try the sign-in">
      <Tag names={["OTPInput"]} />
      <div>
        <h2 className="display" style={{ fontSize: "clamp(44px, 6vw, 88px)", margin: "0 0 12px" }}>Try the sign-in</h2>
        <p className="muted" style={{ maxWidth: "40ch" }}>
          Most patients sign in with a code by SMS. Paste it, type it, or let the phone fill it in. Bangla digits work too.
        </p>
      </div>
      <div className="phone">
        <div className="sms" aria-hidden={status === "success"}>
          <b>Shapla</b> · now
          <br />
          Your sign-in code is <b>{CODE}</b>. It expires in 5 minutes.
        </div>
        <div className="phone-screen">
          <p className="small muted" style={{ margin: 0 }}>Sign in</p>
          <h3 style={{ margin: "4px 0 6px", fontSize: 24 }}>Enter the code</h3>
          <p className="small muted" style={{ margin: "0 0 20px" }}>Sent to +880 17•• ••• 214</p>
          <OTPInput
            value={code}
            status={status}
            accent="#b0305a"
            onChange={(v) => {
              setCode(v);
              setStatus("idle");
            }}
            onComplete={(v) => setStatus(v === CODE ? "success" : "error")}
          />
          <p className="small" role="status" style={{ minHeight: 24, margin: "16px 0 0", color: status === "error" ? "#dc2626" : status === "success" ? "#16a34a" : undefined }}>
            {status === "error" ? "That code doesn't match. Check the message and try again." : status === "success" ? "Signed in. Welcome back, Rumana." : ""}
          </p>
        </div>
      </div>
    </section>
  );
}
