"use client";

import { useEffect, useRef, useState } from "react";
import CopyButton from "./CopyButton";
import type { CursorEffect, Effect } from "./effects";

type Props = {
  effect: Effect;
  activeCursor: CursorEffect | null;
  onCursor: (c: CursorEffect | null) => void;
};

/**
 * One effect. The live demo mounts only while its stage is near the screen and unmounts when it
 * is far away: browsers allow only about 16 WebGL canvases at once.
 */
export default function Specimen({ effect, activeCursor, onCursor }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "250px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const importLine = `import { ${effect.name} } from "animbits/${effect.id}";`;
  const isOn = !!effect.cursor && activeCursor === effect.cursor;

  return (
    <article className="specimen" data-size={effect.size} id={effect.id} aria-labelledby={`${effect.id}-name`}>
      <div className="stage" ref={stageRef}>
        {effect.cursor ? (
          <button type="button" className="toggle" aria-pressed={isOn} onClick={() => onCursor(isOn ? null : effect.cursor!)}>
            {isOn ? "On for this page. Turn off" : "Turn on for this page"}
          </button>
        ) : near && effect.render ? (
          <div key={run} className="fill" style={{ display: "grid", placeItems: "center" }}>
            {effect.render()}
          </div>
        ) : null}
        {effect.replay && near ? (
          <button type="button" className="replay" onClick={() => setRun((r) => r + 1)} aria-label={`Replay ${effect.name}`}>
            Replay
          </button>
        ) : null}
        {effect.hint ? <span className="stage-hint">{effect.hint}</span> : null}
      </div>
      <div className="caption">
        <div className="caption-top">
          <h3 id={`${effect.id}-name`}>
            <a href={`#${effect.id}`}>{effect.name}</a>
          </h3>
          {effect.needs ? <span className="req">{effect.needs === "three" ? "Requires three" : "WebGL2"}</span> : null}
        </div>
        <p>{effect.blurb}</p>
        <div className="import">
          <code>{importLine}</code>
          <CopyButton text={importLine} />
        </div>
      </div>
    </article>
  );
}
