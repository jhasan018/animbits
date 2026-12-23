"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type CSSProperties, type KeyboardEvent } from "react";

type OTPInputProps = {
  /** Number of characters. */
  length?: number;
  /** Controlled value. */
  value?: string;
  onChange?: (value: string) => void;
  /** Called once every box is filled. */
  onComplete?: (value: string) => void;
  /** Form field name; the joined code is submitted under it. */
  name?: string;
  /** Digits only, or letters and digits. */
  type?: "numeric" | "alphanumeric";
  /** "error" shakes the boxes and marks them invalid; "success" turns them green. */
  status?: "idle" | "error" | "success";
  /** Show dots instead of the characters. */
  mask?: boolean;
  autoFocus?: boolean;
  disabled?: boolean;
  /** Accessible name of the whole group. */
  ariaLabel?: string;
  accent?: string;
  errorColor?: string;
  successColor?: string;
  className?: string;
  style?: CSSProperties;
};

// Bangla, Devanagari, Arabic-Indic and Persian digits typed on local keyboards become 0–9.
const LOCAL_DIGITS = /[\u09E6-\u09EF\u0966-\u096F\u0660-\u0669\u06F0-\u06F9]/g;
const toAscii = (s: string) =>
  s.replace(LOCAL_DIGITS, (ch) => {
    const c = ch.charCodeAt(0);
    const base = c >= 0x09e6 && c <= 0x09ef ? 0x09e6 : c >= 0x0966 && c <= 0x096f ? 0x0966 : c >= 0x0660 && c <= 0x0669 ? 0x0660 : 0x06f0;
    return String(c - base);
  });

const CSS = `
.ab-otp{display:inline-flex;gap:.5em;perspective:400px}
.ab-otp input{width:1.6em;height:2em;box-sizing:border-box;padding:0;border:1.5px solid rgba(127,127,127,.45);border-radius:10px;background:transparent;color:inherit;font:inherit;font-size:1.6em;font-weight:700;text-align:center;font-variant-numeric:tabular-nums;outline:none;caret-color:var(--ab-otp-a);transition:border-color .2s,box-shadow .2s;transform-origin:50% 50%}
.ab-otp input:focus{border-color:var(--ab-otp-a);box-shadow:0 0 0 3px color-mix(in srgb,var(--ab-otp-a) 25%,transparent)}
.ab-otp input[data-flip]{animation:ab-otp-flip .32s cubic-bezier(.22,1,.36,1)}
.ab-otp[data-status=error] input{border-color:var(--ab-otp-e)}
.ab-otp[data-status=error]{animation:ab-otp-shake .4s}
.ab-otp[data-status=success] input{border-color:var(--ab-otp-s);color:var(--ab-otp-s);animation:ab-otp-hop .5s cubic-bezier(.34,1.56,.64,1) both}
${Array.from({ length: 12 }, (_, i) => `.ab-otp[data-status=success] input:nth-child(${i + 1}){animation-delay:${i * 45}ms}`).join("")}
@keyframes ab-otp-flip{0%{transform:rotateX(-90deg);opacity:.4}100%{transform:none;opacity:1}}
@keyframes ab-otp-shake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
@keyframes ab-otp-hop{40%{transform:translateY(-8px)}}
@media (prefers-reduced-motion:reduce){.ab-otp,.ab-otp input{animation:none!important;transition:none!important}}
`;

/**
 * A one-time-code input: one box per character, with a split-flap flip as each one is typed.
 * Pasting a whole code fills every box, and phone autofill (autocomplete="one-time-code") works.
 */
export default function OTPInput({
  length = 6,
  value,
  onChange,
  onComplete,
  name,
  type = "numeric",
  status = "idle",
  mask = false,
  autoFocus = false,
  disabled = false,
  ariaLabel = "Verification code",
  accent = "#2563eb",
  errorColor = "#dc2626",
  successColor = "#16a34a",
  className = "",
  style,
}: OTPInputProps) {
  const [own, setOwn] = useState("");
  const code = (value ?? own).slice(0, length);
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const lastComplete = useRef("");

  const clean = (s: string) => {
    const a = toAscii(s);
    return (type === "numeric" ? a.replace(/\D/g, "") : a.replace(/[^0-9a-z]/gi, "").toUpperCase()).split("");
  };

  const commit = (next: string) => {
    const v = next.slice(0, length);
    if (value === undefined) setOwn(v);
    onChange?.(v);
    if (v.length === length && v !== lastComplete.current) {
      lastComplete.current = v;
      onComplete?.(v);
    }
    if (v.length < length) lastComplete.current = "";
  };

  const flip = (i: number) => {
    const el = refs.current[i];
    if (!el) return;
    el.removeAttribute("data-flip");
    void el.offsetWidth;
    el.setAttribute("data-flip", "");
  };

  // Put characters in from box i onward (typing one, or pasting/autofilling many).
  const fill = (i: number, chars: string[]) => {
    if (!chars.length) return;
    const arr = code.padEnd(length, " ").split("");
    let k = i;
    for (const ch of chars) {
      if (k >= length) break;
      arr[k] = ch;
      flip(k);
      k++;
    }
    commit(arr.join("").replace(/\s+$/, "").replace(/ /g, ""));
    refs.current[Math.min(k, length - 1)]?.focus();
  };

  const onKey = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = code.split("");
      if (arr[i]) {
        arr.splice(i, 1);
        commit(arr.join(""));
      } else if (i > 0) {
        arr.splice(i - 1, 1);
        commit(arr.join(""));
        refs.current[i - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && i > 0) {
      e.preventDefault();
      refs.current[i - 1]?.focus();
    } else if (e.key === "ArrowRight" && i < length - 1) {
      e.preventDefault();
      refs.current[Math.min(i + 1, code.length)]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      refs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      refs.current[Math.min(code.length, length - 1)]?.focus();
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const chars = clean(e.clipboardData.getData("text"));
    // A whole code replaces everything; a fragment goes in where you are.
    if (chars.length >= length) fill(0, chars);
    else fill(Math.min(refs.current.indexOf(e.currentTarget), code.length), chars);
  };

  useEffect(() => {
    if (autoFocus) refs.current[0]?.focus();
  }, [autoFocus]);

  const vars = { "--ab-otp-a": accent, "--ab-otp-e": errorColor, "--ab-otp-s": successColor, ...style } as CSSProperties;
  return (
    <div className={`ab-otp ${className}`} role="group" aria-label={ariaLabel} data-status={status} style={vars}>
      <style href="animbits-otp-input" precedence="animbits">
        {CSS}
      </style>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          value={code[i] ?? ""}
          type={mask ? "password" : "text"}
          inputMode={type === "numeric" ? "numeric" : "text"}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Character ${i + 1} of ${length}`}
          aria-invalid={status === "error" || undefined}
          disabled={disabled}
          // Typing into a filled box replaces its character.
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const raw = e.currentTarget.value;
            const chars = clean(raw);
            // The box held one character; the new one is the last typed (or a whole autofilled code).
            if (chars.length > 1 && raw.length > 2) fill(i, chars);
            else if (chars.length) fill(i, [chars[chars.length - 1]]);
          }}
          onKeyDown={(e) => onKey(i, e)}
          onPaste={onPaste}
          // Don't let a box be skipped: focusing past the end jumps to the first empty one.
          onMouseDown={(e) => {
            if (i > code.length) {
              e.preventDefault();
              refs.current[code.length]?.focus();
            }
          }}
        />
      ))}
      {name ? <input type="hidden" name={name} value={code} /> : null}
    </div>
  );
}
