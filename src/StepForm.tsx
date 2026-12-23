"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";

export type FormStep = {
  /** Short name, shown in the progress bar and read to screen readers. */
  title: string;
  /** The fields of this step. Use normal inputs with `name` and `required`, `type="email"` and so on. */
  content: ReactNode;
  /** Extra check before moving on. Return an error message to stay on this step, or nothing to continue. */
  validate?: (data: FormData) => string | void | Promise<string | void>;
};

type StepFormProps = {
  steps: FormStep[];
  /** Called with every field from every step when the last step is sent. */
  onSubmit: (data: FormData) => void | Promise<void>;
  className?: string;
  style?: CSSProperties;
  /** Color of the progress bar and active step. */
  accent?: string;
  /** Button labels, e.g. Bangla. */
  labels?: { next?: string; back?: string; submit?: string; step?: string; of?: string };
  /** Class for the buttons. */
  buttonClassName?: string;
  /** Content shown after a successful submit. */
  done?: ReactNode;
};

/**
 * A form split into steps (bookings, enquiries, sign-ups). A bar fills as you go, each step slides in
 * from the side you're heading, and the box resizes smoothly. Each step is checked with the browser's
 * own validation (required, email, pattern…) plus your own rule before moving on. All fields stay in one
 * real <form>, so the final FormData has everything, and Enter moves to the next step.
 */
export default function StepForm({
  steps,
  onSubmit,
  className = "",
  style,
  accent = "#f2b705",
  labels = {},
  buttonClassName = "",
  done,
}: StepFormProps) {
  const L = { next: "Next", back: "Back", submit: "Send", step: "Step", of: "of", ...labels };
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLFieldSetElement | null)[]>([]);
  const lastH = useRef(0);
  const first = useRef(true);
  const n = steps.length;
  const lastStep = i === n - 1;

  // Slide the new step in, resize the box, and move focus to its first field.
  useLayoutEffect(() => {
    const box = boxRef.current, panel = panels.current[i];
    if (!box || !panel) return;
    const h = panel.offsetHeight;
    if (first.current) {
      first.current = false;
      lastH.current = h;
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      panel.animate([{ opacity: 0, transform: `translateX(${dir * 48}px)` }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" });
      if (lastH.current && lastH.current !== h) box.animate([{ height: `${lastH.current}px` }, { height: `${h}px` }], { duration: 400, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    lastH.current = h;
    const f = panel.querySelector<HTMLElement>("input:not([type=hidden]),select,textarea,button");
    (f ?? panel).focus({ preventScroll: true });
  }, [i, dir]);

  useEffect(() => {
    if (!error) return;
    const box = boxRef.current;
    if (box && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      box.animate([{ transform: "translateX(0)" }, { transform: "translateX(-8px)" }, { transform: "translateX(7px)" }, { transform: "translateX(-4px)" }, { transform: "translateX(0)" }], { duration: 360 });
  }, [error]);

  const checkStep = async () => {
    const panel = panels.current[i];
    if (!panel) return true;
    // Native checks first (required, type, pattern…); the browser shows its own message on the first bad field.
    const fields = Array.from(panel.querySelectorAll<HTMLInputElement>("input,select,textarea"));
    for (const f of fields) {
      if (!f.checkValidity()) {
        f.reportValidity();
        setError("");
        return false;
      }
    }
    const v = steps[i].validate;
    if (v && formRef.current) {
      const msg = await v(new FormData(formRef.current));
      if (msg) {
        setError(msg);
        return false;
      }
    }
    setError("");
    return true;
  };

  const go = async (d: 1 | -1) => {
    if (d === 1 && !(await checkStep())) return;
    setError("");
    setDir(d);
    setI((x) => Math.max(0, Math.min(n - 1, x + d)));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!lastStep) return go(1); // Enter on an earlier step moves on
    if (!(await checkStep()) || !formRef.current) return;
    setBusy(true);
    try {
      await onSubmit(new FormData(formRef.current));
      if (done) setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  if (sent && done) return <div className={className} style={style} role="status">{done}</div>;

  return (
    <form ref={formRef} className={className} style={{ ["--ab-sf-accent" as string]: accent, ...style }} onSubmit={submit} noValidate data-ab-sf="">
      <style href="animbits-step-form" precedence="animbits">
        {`[data-ab-sf] .ab-sf-steps{display:flex;gap:8px;list-style:none;margin:0 0 28px;padding:0}
[data-ab-sf] .ab-sf-steps li{flex:1;font-size:13px;font-weight:600}
[data-ab-sf] .ab-sf-steps li span{display:block;opacity:.55;transition:opacity .3s;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-ab-sf] .ab-sf-steps li[data-on] span{opacity:1}
[data-ab-sf] .ab-sf-steps i{display:block;height:4px;border-radius:4px;background:rgba(127,127,127,.25);overflow:hidden}
[data-ab-sf] .ab-sf-steps i::after{content:"";display:block;height:100%;background:var(--ab-sf-accent);transform:scaleX(0);transform-origin:0 50%;transition:transform .5s cubic-bezier(.65,0,.35,1)}
[data-ab-sf] .ab-sf-steps li[data-on] i::after{transform:scaleX(1)}
[data-ab-sf] fieldset{border:0;margin:0;padding:0;min-width:0}
[data-ab-sf] fieldset:focus{outline:none}
[data-ab-sf] .ab-sf-box{overflow:hidden;padding:4px;margin:-4px}
[data-ab-sf] .ab-sf-err{color:#ef4444;font-size:14px;margin:12px 0 0;min-height:1.4em}
[data-ab-sf] .ab-sf-nav{display:flex;gap:10px;margin-top:20px}
[data-ab-sf] .ab-sf-nav .ab-sf-next{margin-left:auto}
@media (prefers-reduced-motion:reduce){[data-ab-sf] .ab-sf-steps i::after{transition:none}}`}
      </style>
      <ol className="ab-sf-steps" aria-label={`${L.step} ${i + 1} ${L.of} ${n}: ${steps[i].title}`}>
        {steps.map((s, k) => (
          <li key={k} data-on={k <= i ? "" : undefined} aria-current={k === i ? "step" : undefined}>
            <i aria-hidden="true" />
            <span>{s.title}</span>
          </li>
        ))}
      </ol>
      <div ref={boxRef} className="ab-sf-box">
        {steps.map((s, k) => (
          <fieldset
            key={k}
            ref={(el) => {
              panels.current[k] = el;
            }}
            hidden={k !== i}
            tabIndex={-1}
            aria-label={`${L.step} ${k + 1} ${L.of} ${n}: ${s.title}`}
          >
            {s.content}
          </fieldset>
        ))}
      </div>
      <p className="ab-sf-err" role="alert">{error}</p>
      <div className="ab-sf-nav">
        {i > 0 ? (
          <button type="button" className={buttonClassName} onClick={() => go(-1)} disabled={busy}>
            {L.back}
          </button>
        ) : null}
        <button type="submit" className={`ab-sf-next ${buttonClassName}`} disabled={busy} aria-busy={busy || undefined}>
          {lastStep ? L.submit : L.next}
        </button>
      </div>
    </form>
  );
}
