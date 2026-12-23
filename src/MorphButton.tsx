"use client";

import * as ReactDOM from "react-dom";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

export type MorphButtonStatus = "idle" | "loading" | "success" | "error";

type MorphButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick" | "color"> & {
  children: ReactNode;
  /**
   * Return a promise to drive the button: spinner while it runs, a check if it resolves, a cross if it rejects.
   */
  onClick?: (e: MouseEvent<HTMLButtonElement>) => unknown;
  /** Control the state yourself instead (for forms that report their own result). */
  status?: MorphButtonStatus;
  /** "circle" shrinks to a round button while busy; "keep" keeps the width. */
  shape?: "circle" | "keep";
  /** Back to the label after success or error, in ms (0 = stay). Ignored when `status` is set. */
  resetAfter?: number;
  /** What screen readers hear in each state. */
  loadingText?: string;
  successText?: string;
  errorText?: string;
  /** Button background. */
  color?: string;
  textColor?: string;
  successColor?: string;
  errorColor?: string;
};

// React 19's useFormStatus lets the button follow a <form action={…}>. React 18 lacks it.
const useFormStatusSafe: () => { pending: boolean } =
  (ReactDOM as unknown as { useFormStatus?: () => { pending: boolean } }).useFormStatus ?? (() => ({ pending: false }));

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const CSS = `
.ab-mb{position:relative;box-sizing:border-box;display:inline-grid;place-items:center;overflow:hidden;white-space:nowrap;border:0;cursor:pointer;font:inherit;font-weight:600;line-height:1;height:3em;padding:0 1.5em;border-radius:999px;background:var(--ab-mb-bg);color:var(--ab-mb-fg);vertical-align:middle;
transition:width .45s cubic-bezier(.65,0,.35,1),padding .45s cubic-bezier(.65,0,.35,1),background-color .3s}
.ab-mb>*{grid-area:1/1}
.ab-mb:focus-visible{outline:2px solid var(--ab-mb-bg);outline-offset:3px}
.ab-mb[data-state=success]{background:var(--ab-mb-ok)}
.ab-mb[data-state=error]{background:var(--ab-mb-err);animation:ab-mb-shake .4s .2s}
.ab-mb[data-shape=circle]:not([data-state=idle]){padding:0}
.ab-mb[aria-disabled=true]{cursor:progress}
.ab-mb:disabled{opacity:.5;cursor:not-allowed}
.ab-mb-label{transition:opacity .2s,transform .35s cubic-bezier(.22,1,.36,1)}
.ab-mb:not([data-state=idle]) .ab-mb-label{opacity:0;transform:translateY(-70%)}
.ab-mb-icon{position:absolute;inset:0;display:grid;place-items:center;opacity:0;transform:scale(.5);transition:opacity .2s,transform .35s cubic-bezier(.22,1,.36,1)}
.ab-mb-icon svg{width:1.35em;height:1.35em;overflow:visible}
.ab-mb[data-state=loading] .ab-mb-spin,.ab-mb[data-state=success] .ab-mb-ok,.ab-mb[data-state=error] .ab-mb-err{opacity:1;transform:none;transition-delay:.15s}
.ab-mb-spin svg{animation:ab-mb-rot .8s linear infinite}
.ab-mb-ok path,.ab-mb-err path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .4s .3s ease-out}
.ab-mb[data-state=success] .ab-mb-ok path,.ab-mb[data-state=error] .ab-mb-err path{stroke-dashoffset:0}
.ab-mb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap}
@keyframes ab-mb-rot{to{transform:rotate(360deg)}}
@keyframes ab-mb-shake{20%,60%{transform:translateX(-4px)}40%,80%{transform:translateX(4px)}}
@media (prefers-reduced-motion:reduce){.ab-mb,.ab-mb *{transition:none!important;animation:none!important}.ab-mb-ok path,.ab-mb-err path{stroke-dashoffset:0}}
`;

/**
 * A submit button that becomes a spinner while work runs, then a check or a cross.
 *
 *   <MorphButton onClick={() => saveProfile()}>Save</MorphButton>          promise-driven
 *   <form action={subscribe}><MorphButton>Subscribe</MorphButton></form>     follows the form action
 *   <MorphButton status={state}>Send</MorphButton>                          you control it
 */
const MorphButton = forwardRef<HTMLButtonElement, MorphButtonProps>(function MorphButton(
  {
    children,
    onClick,
    status,
    shape = "circle",
    resetAfter = 2000,
    loadingText = "Working…",
    successText = "Done",
    errorText = "Something went wrong",
    color = "#111111",
    textColor = "#ffffff",
    successColor = "#16a34a",
    errorColor = "#dc2626",
    type = "submit",
    className = "",
    style,
    ...rest
  },
  ref
) {
  const btnRef = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => btnRef.current as HTMLButtonElement);
  const [own, setOwn] = useState<MorphButtonStatus>("idle");
  const { pending } = useFormStatusSafe();
  const wasPending = useRef(false);
  const resetTimer = useRef(0);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(resetTimer.current);
    };
  }, []);

  const scheduleReset = () => {
    clearTimeout(resetTimer.current);
    if (resetAfter > 0) resetTimer.current = window.setTimeout(() => mounted.current && setOwn("idle"), resetAfter);
  };

  // Follow a form action's pending state.
  useEffect(() => {
    if (pending) {
      wasPending.current = true;
      clearTimeout(resetTimer.current);
      setOwn("loading");
    } else if (wasPending.current) {
      wasPending.current = false;
      setOwn("success");
      scheduleReset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  const state: MorphButtonStatus = status ?? own;
  const busy = state === "loading";

  // Width morph: from the label's width to a circle and back. CSS can't animate width:auto, so we measure.
  const idleWidth = useRef(0);
  const prev = useRef<MorphButtonStatus>(state);
  useIsoLayoutEffect(() => {
    const btn = btnRef.current;
    const from = prev.current;
    prev.current = state;
    if (!btn || shape !== "circle" || from === state) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (from === "idle") {
      idleWidth.current = btn.offsetWidth;
      if (reduced) return;
      btn.style.width = `${idleWidth.current}px`;
      void btn.offsetWidth; // apply the start width before changing it
      btn.style.width = `${btn.offsetHeight}px`;
    } else if (state === "idle") {
      if (reduced || !idleWidth.current) {
        btn.style.width = "";
        return;
      }
      btn.style.width = `${idleWidth.current}px`;
      const t = window.setTimeout(() => (btn.style.width = ""), 480);
      return () => clearTimeout(t);
    }
  }, [state, shape]);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (busy) {
      // Already working: no double submits (also blocks Enter in the form).
      e.preventDefault();
      return;
    }
    const result = onClick?.(e);
    if (status !== undefined || !result || typeof (result as Promise<unknown>).then !== "function") return;
    clearTimeout(resetTimer.current);
    setOwn("loading");
    (result as Promise<unknown>).then(
      () => {
        if (!mounted.current) return;
        setOwn("success");
        scheduleReset();
      },
      () => {
        if (!mounted.current) return;
        setOwn("error");
        scheduleReset();
      }
    );
  };

  const live = state === "loading" ? loadingText : state === "success" ? successText : state === "error" ? errorText : "";
  const vars = { "--ab-mb-bg": color, "--ab-mb-fg": textColor, "--ab-mb-ok": successColor, "--ab-mb-err": errorColor } as React.CSSProperties;

  return (
    <>
      <style href="animbits-morph-button" precedence="animbits">
        {CSS}
      </style>
      <button
        ref={btnRef}
        type={type}
        className={`ab-mb ${className}`}
        data-state={state}
        data-shape={shape}
        aria-busy={busy || undefined}
        aria-disabled={busy || undefined}
        style={{ ...vars, ...style }}
        onClick={handleClick}
        {...rest}
      >
        <span className="ab-mb-label">{children}</span>
        <span className="ab-mb-icon ab-mb-spin" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
            <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
        <span className="ab-mb-icon ab-mb-ok" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="ab-mb-icon ab-mb-err" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path pathLength={1} d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
      </button>
      <span className="ab-mb-sr" role="status" aria-live="polite">
        {live}
      </span>
    </>
  );
});

export default MorphButton;
