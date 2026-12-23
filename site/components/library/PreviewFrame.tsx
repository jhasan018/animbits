"use client";

import { morphName } from "animbits/utils";
import { useRef, useState } from "react";

/** The live component, running in its own page inside a framed window. */
export default function PreviewFrame({ id, name }: { id: string; name: string }) {
  const [phone, setPhone] = useState(false);
  const [key, setKey] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const src = id === "page-transition" ? "/preview/page-transition" : `/preview/${id}`;
  return (
    <div className="lib-frame" style={{ viewTransitionName: morphName(`frame-${id}`) }}>
      <div className="lib-frame-bar">
        <span className="lib-frame-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="lib-frame-title">Live preview</span>
        <div className="lib-frame-tools">
          <div className="lib-seg" role="group" aria-label="Preview size">
            <button aria-pressed={!phone} onClick={() => setPhone(false)}>Desktop</button>
            <button aria-pressed={phone} onClick={() => setPhone(true)}>Phone</button>
          </div>
          <button className="lib-tool" onClick={() => { setLoaded(false); setKey((k) => k + 1); }}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
            Replay
          </button>
          <a className="lib-tool" href={src} target="_blank" rel="noreferrer">
            Open
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
          </a>
        </div>
      </div>
      <div className="lib-frame-stage" data-phone={phone ? "" : undefined}>
        {!loaded ? <div className="lib-frame-loading" aria-hidden="true" /> : null}
        <iframe key={key} ref={frame} src={src} title={`${name}, live preview`} onLoad={() => setLoaded(true)} />
      </div>
    </div>
  );
}
