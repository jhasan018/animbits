"use client";

import {
  forwardRef,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

type FieldElement = HTMLInputElement & HTMLTextAreaElement;

type AnimatedFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  /** Visible label. It sits inside the field and floats up when the field is focused or filled. */
  label: ReactNode;
  /** Help text under the field, read by screen readers with the field. */
  hint?: ReactNode;
  /** Error to show (controlled). Leave it out to let the field validate itself. */
  error?: string | null;
  /** Show the success state: true for just the check mark, or a message. */
  success?: boolean | string;
  /** Your own check, run when the field loses focus (and while typing once an error shows). Return an error message or nothing. */
  validate?: (value: string) => string | null | undefined;
  /** Also use the browser's checks (required, type="email", minLength, pattern…) with the browser's own messages. */
  nativeValidation?: boolean;
  /** Show a check mark once a touched field is valid and not empty. */
  showValid?: boolean;
  /** A textarea instead of an input. */
  multiline?: boolean;
  rows?: number;
  accent?: string;
  errorColor?: string;
  successColor?: string;
  /** Class for the outer wrapper. */
  className?: string;
  /** Class for the input or textarea. */
  inputClassName?: string;
};

const CSS = `
.ab-f{--ab-f-line:rgba(127,127,127,.45);display:grid;gap:0;font:inherit;text-align:left}
.ab-f-box{position:relative;display:block}
.ab-f-input{box-sizing:border-box;width:100%;font:inherit;color:inherit;background:transparent;border:1.5px solid var(--ab-f-line);border-radius:10px;padding:1.45em .95em .5em;outline:none;transition:border-color .2s,box-shadow .2s;resize:vertical}
.ab-f-input:focus{border-color:var(--ab-f-accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--ab-f-accent) 22%,transparent)}
.ab-f-label{position:absolute;left:1em;top:1.2em;transform-origin:0 0;pointer-events:none;opacity:.7;line-height:1.2;transition:transform .2s cubic-bezier(.22,1,.36,1),opacity .2s,color .2s;max-width:calc(100% - 2.5em);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ab-f-input:focus+.ab-f-label,.ab-f-input:not(:placeholder-shown)+.ab-f-label,.ab-f-input:autofill+.ab-f-label,.ab-f[data-float] .ab-f-label{transform:translateY(-.75em) scale(.78);opacity:1}
.ab-f-input:focus+.ab-f-label{color:var(--ab-f-accent)}
.ab-f-input::placeholder{opacity:0;transition:opacity .2s}
.ab-f-input:focus::placeholder,.ab-f[data-float] .ab-f-input::placeholder{opacity:.5}
.ab-f[data-state=error] .ab-f-input{border-color:var(--ab-f-err)}
.ab-f[data-state=error] .ab-f-input:focus{box-shadow:0 0 0 3px color-mix(in srgb,var(--ab-f-err) 22%,transparent)}
.ab-f[data-state=error] .ab-f-label{color:var(--ab-f-err)}
.ab-f[data-state=success] .ab-f-input{border-color:var(--ab-f-ok)}
.ab-f-icon{position:absolute;right:.9em;top:1.15em;width:1.2em;height:1.2em;color:var(--ab-f-ok);opacity:0;transform:scale(.5);transition:opacity .2s,transform .3s cubic-bezier(.34,1.56,.64,1)}
.ab-f[data-state=success] .ab-f-icon{opacity:1;transform:none}
.ab-f-icon path{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset .35s .1s ease-out}
.ab-f[data-state=success] .ab-f-icon path{stroke-dashoffset:0}
.ab-f-msgwrap{display:grid;grid-template-rows:0fr;transition:grid-template-rows .25s cubic-bezier(.22,1,.36,1)}
.ab-f-msgwrap[data-open]{grid-template-rows:1fr}
.ab-f-msg{overflow:hidden;min-height:0;font-size:.85em;line-height:1.4}
.ab-f-msg>span{display:block;padding-top:.4em;opacity:0;transform:translateY(-.4em);transition:opacity .2s,transform .25s cubic-bezier(.22,1,.36,1)}
.ab-f-msgwrap[data-open] .ab-f-msg>span{opacity:1;transform:none}
.ab-f[data-state=error] .ab-f-msg{color:var(--ab-f-err)}
.ab-f[data-state=success] .ab-f-msg{color:var(--ab-f-ok)}
.ab-f-hint{font-size:.85em;opacity:.65;padding-top:.4em}
@media (prefers-reduced-motion:reduce){.ab-f *{transition:none!important}.ab-f-icon path{stroke-dashoffset:0}}
`;

// When a form is submitted with invalid fields, focus only the first one.
let focusedInvalidThisTick = false;

/**
 * A text field whose label floats, and whose error and success messages animate in.
 * The label is a real <label>, errors set aria-invalid and are linked with aria-describedby.
 */
const AnimatedField = forwardRef<FieldElement, AnimatedFieldProps>(function AnimatedField(
  {
    label,
    hint,
    error,
    success,
    validate,
    nativeValidation = true,
    showValid = false,
    multiline = false,
    rows = 4,
    accent = "#2563eb",
    errorColor = "#dc2626",
    successColor = "#16a34a",
    className = "",
    inputClassName = "",
    id,
    placeholder,
    required,
    onBlur,
    onChange,
    onInvalid,
    style,
    ...rest
  },
  ref
) {
  const auto = useId();
  const fieldId = id ?? `ab-f-${auto}`;
  const msgId = `${fieldId}-msg`;
  const hintId = `${fieldId}-hint`;
  const inputRef = useRef<FieldElement>(null);
  useImperativeHandle(ref, () => inputRef.current as FieldElement);
  const [own, setOwn] = useState<string>("");
  const [touchedValid, setTouchedValid] = useState(false);
  const touched = useRef(false);

  const check = (el: FieldElement) => {
    const custom = validate?.(el.value);
    if (custom) return custom;
    if (nativeValidation && !el.validity.valid) return el.validationMessage;
    return "";
  };
  const run = (el: FieldElement) => {
    const msg = check(el);
    setOwn(msg);
    setTouchedValid(!msg && el.value.trim() !== "");
  };

  const errorText = error !== undefined && error !== null ? error : own;
  const successText = typeof success === "string" ? success : "";
  const state = errorText ? "error" : success || (showValid && touchedValid) ? "success" : "idle";
  const message = errorText || (state === "success" ? successText : "");

  // Keep the last message during the closing animation.
  const lastMessage = useRef("");
  if (message) lastMessage.current = message;

  const handleBlur = (e: FocusEvent<FieldElement>) => {
    touched.current = true;
    run(e.currentTarget);
    onBlur?.(e as FocusEvent<HTMLInputElement>);
  };
  const handleChange = (e: ChangeEvent<FieldElement>) => {
    // While typing, only ever clear an error (as soon as it's fixed) or drop the check mark.
    // A new error waits for blur, so screen readers aren't told a different error on every keystroke.
    if (touched.current) {
      const msg = check(e.currentTarget);
      if (!msg) {
        setOwn("");
        setTouchedValid(e.currentTarget.value.trim() !== "");
      } else if (touchedValid) setTouchedValid(false);
    }
    onChange?.(e as ChangeEvent<HTMLInputElement>);
  };
  const handleInvalid = (e: FormEvent<FieldElement>) => {
    // Show our message instead of the browser's bubble.
    e.preventDefault();
    touched.current = true;
    run(e.currentTarget);
    if (!focusedInvalidThisTick) {
      focusedInvalidThisTick = true;
      e.currentTarget.focus();
      setTimeout(() => (focusedInvalidThisTick = false), 0);
    }
    onInvalid?.(e as FormEvent<HTMLInputElement>);
  };

  // Only point at the message while one is showing; the closing animation keeps stale text in the DOM.
  const describedBy = [hint ? hintId : "", message ? msgId : ""].filter(Boolean).join(" ") || undefined;
  const vars = { "--ab-f-accent": accent, "--ab-f-err": errorColor, "--ab-f-ok": successColor, ...style } as React.CSSProperties;
  const common = {
    ref: inputRef,
    id: fieldId,
    className: `ab-f-input ${inputClassName}`,
    // A blank placeholder lets CSS know when the field is empty (:placeholder-shown).
    placeholder: placeholder ?? " ",
    required,
    "aria-invalid": state === "error" || undefined,
    "aria-describedby": describedBy,
    onBlur: handleBlur,
    onChange: handleChange,
    onInvalid: handleInvalid,
  };

  return (
    <div className={`ab-f ${className}`} data-state={state} data-float={placeholder ? "" : undefined} style={vars}>
      <style href="animbits-animated-field" precedence="animbits">
        {CSS}
      </style>
      <div className="ab-f-box">
        {multiline ? (
          <textarea {...(rest as object)} {...common} rows={rows} />
        ) : (
          <input {...rest} {...common} />
        )}
        <label htmlFor={fieldId} className="ab-f-label">
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
        <svg className="ab-f-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path pathLength={1} d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {hint ? (
        <div id={hintId} className="ab-f-hint">
          {hint}
        </div>
      ) : null}
      <div className="ab-f-msgwrap" data-open={message ? "" : undefined}>
        <div id={msgId} className="ab-f-msg" aria-live="polite">
          {/* A closed message stays in the DOM for its closing animation, but hidden from screen readers. */}
          <span aria-hidden={message ? undefined : true}>{message || lastMessage.current}</span>
        </div>
      </div>
    </div>
  );
});

export default AnimatedField;
