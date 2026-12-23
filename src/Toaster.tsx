"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type ToastType = "default" | "success" | "error" | "info" | "loading";

export type ToastOptions = {
  type?: ToastType;
  /** Second line under the message. */
  description?: ReactNode;
  /** ms before it leaves by itself. Infinity keeps it until dismissed. Errors stay twice as long. */
  duration?: number;
  /** A button inside the toast, e.g. Undo. */
  action?: { label: string; onClick: () => void };
  /** Reuse an id to update a toast in place (e.g. loading → success). */
  id?: string;
};

type Toast = ToastOptions & { id: string; message: ReactNode; createdAt: number; leaving?: boolean };

// A tiny store shared by toast() and <Toaster />.
let toasts: Toast[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
let counter = 0;

function add(message: ReactNode, opts: ToastOptions = {}): string {
  const id = opts.id ?? `t${++counter}`;
  const existing = toasts.find((t) => t.id === id);
  if (existing) toasts = toasts.map((t) => (t.id === id ? { ...t, ...opts, message, createdAt: Date.now(), leaving: false } : t));
  else toasts = [{ ...opts, id, message, createdAt: Date.now() }, ...toasts];
  emit();
  return id;
}

/**
 * Show a toast from anywhere in client code:
 *
 *   toast("Saved")
 *   toast.success("Order placed", { description: "We'll text you when it ships." })
 *   const id = toast.loading("Uploading…");  toast.success("Uploaded", { id })
 *   toast("Deleted", { action: { label: "Undo", onClick: restore } })
 */
export const toast = Object.assign((message: ReactNode, opts?: ToastOptions) => add(message, opts), {
  success: (m: ReactNode, o?: ToastOptions) => add(m, { ...o, type: "success" }),
  error: (m: ReactNode, o?: ToastOptions) => add(m, { ...o, type: "error" }),
  info: (m: ReactNode, o?: ToastOptions) => add(m, { ...o, type: "info" }),
  loading: (m: ReactNode, o?: ToastOptions) => add(m, { duration: Infinity, ...o, type: "loading" }),
  dismiss: (id?: string) => {
    toasts = toasts.map((t) => (id == null || t.id === id ? { ...t, leaving: true } : t));
    emit();
  },
});

type ToasterProps = {
  position?: "bottom-right" | "bottom-left" | "bottom-center" | "top-right" | "top-left" | "top-center";
  /** Default time on screen, ms. */
  duration?: number;
  /** How many show in the collapsed stack. */
  visible?: number;
  /** Toast width, px. */
  width?: number;
  /** Colors. */
  theme?: "dark" | "light";
  className?: string;
  style?: CSSProperties;
  zIndex?: number;
};

const ICONS: Record<ToastType, ReactNode> = {
  default: null,
  success: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  error: <path d="M7 7l10 10M17 7L7 17" />,
  info: <path d="M12 11v6M12 7.5v.01" />,
  loading: null,
};
const TINT: Record<ToastType, string> = { default: "", success: "#22c55e", error: "#ef4444", info: "#3b82f6", loading: "" };

/**
 * Where toasts appear. Mount it once (e.g. in your root layout). New toasts stack on top, older ones
 * tuck in behind; hover or focus the stack to spread it out. Swipe a toast sideways to dismiss it.
 * Timers pause while you hover and while the tab is hidden. Screen readers hear each message once.
 */
export function Toaster({
  position = "bottom-right",
  duration = 4000,
  visible = 3,
  width = 360,
  theme = "dark",
  className = "",
  style,
  zIndex = 1100,
}: ToasterProps) {
  const [list, setList] = useState<Toast[]>(toasts);
  const [expanded, setExpanded] = useState(false);
  const heights = useRef(new Map<string, number>());
  const [, force] = useState(0);
  const els = useRef(new Map<string, HTMLLIElement>());
  const top = position.startsWith("top");

  useEffect(() => {
    const f = () => setList(toasts);
    subs.add(f);
    f();
    return () => {
      subs.delete(f);
    };
  }, []);

  // Timers: each toast leaves after its duration, paused while hovered or the tab is hidden.
  const paused = expanded;
  useEffect(() => {
    if (paused) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const startedAt = Date.now();
    list.forEach((t) => {
      if (t.leaving) return;
      const d = t.duration ?? (t.type === "error" ? duration * 2 : duration);
      if (!Number.isFinite(d)) return;
      const left = Math.max(0, d - (startedAt - t.createdAt));
      timers.push(setTimeout(() => !document.hidden && toast.dismiss(t.id), left));
    });
    return () => timers.forEach(clearTimeout);
  }, [list, paused, duration]);

  // While paused, push createdAt forward so the remaining time is kept.
  useEffect(() => {
    if (!paused) return;
    const t0 = Date.now();
    return () => {
      const dt = Date.now() - t0;
      toasts = toasts.map((t) => ({ ...t, createdAt: t.createdAt + dt }));
      emit();
    };
  }, [paused]);

  // Remove toasts once their exit animation has played.
  useEffect(() => {
    const gone = list.filter((t) => t.leaving);
    if (!gone.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tm = setTimeout(() => {
      toasts = toasts.filter((t) => !t.leaving);
      emit();
    }, reduced ? 0 : 320);
    return () => clearTimeout(tm);
  }, [list]);

  useLayoutEffect(() => {
    let changed = false;
    els.current.forEach((el, id) => {
      const h = el.offsetHeight;
      if (heights.current.get(id) !== h) {
        heights.current.set(id, h);
        changed = true;
      }
    });
    if (changed) force((x) => x + 1);
  });

  const live = list.filter((t) => !t.leaving);
  const gap = 10;
  let acc = 0;
  const offsets = new Map<string, number>();
  live.forEach((t) => {
    offsets.set(t.id, acc);
    acc += (heights.current.get(t.id) ?? 64) + gap;
  });
  const frontH = heights.current.get(live[0]?.id ?? "") ?? 64;
  const dark = theme === "dark";

  // Swipe to dismiss.
  const swipe = useRef<{ id: string; x: number; dx: number; pid: number } | null>(null);
  const onDown = (e: React.PointerEvent, id: string) => {
    if ((e.target as Element).closest("button")) return;
    swipe.current = { id, x: e.clientX, dx: 0, pid: e.pointerId };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const s = swipe.current;
    if (!s || s.pid !== e.pointerId) return;
    s.dx = e.clientX - s.x;
    const el = els.current.get(s.id);
    if (el) {
      el.style.setProperty("--sx", `${s.dx}px`);
      el.style.transition = "none";
      el.style.opacity = String(Math.max(0, 1 - Math.abs(s.dx) / 260));
    }
  };
  const onUp = () => {
    const s = swipe.current;
    if (!s) return;
    swipe.current = null;
    const el = els.current.get(s.id);
    if (!el) return;
    el.style.transition = "";
    if (Math.abs(s.dx) > 90) {
      el.style.setProperty("--sx", `${Math.sign(s.dx) * 400}px`);
      toast.dismiss(s.id);
    } else {
      el.style.setProperty("--sx", "0px");
      el.style.opacity = "";
    }
  };

  const [v, h] = position.split("-") as ["top" | "bottom", "left" | "right" | "center"];
  const wrap: CSSProperties = {
    position: "fixed",
    zIndex,
    width: `min(${width}px, calc(100vw - 32px))`,
    [v]: 16,
    ...(h === "center" ? { left: "50%", transform: "translateX(-50%)" } : { [h]: 16 }),
    ...style,
  };

  return (
    <section aria-label="Notifications" className={className} style={wrap} data-ab-toaster="">
      <style href="animbits-toaster" precedence="animbits">
        {`[data-ab-toaster] ol{list-style:none;margin:0;padding:0;position:relative}
[data-ab-toaster] li{position:absolute;left:0;right:0;box-sizing:border-box;display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:14px;font-size:14px;line-height:1.4;box-shadow:0 10px 30px rgba(0,0,0,.25);touch-action:pan-y;transition:transform .45s cubic-bezier(.22,1,.36,1),opacity .35s ease;will-change:transform}
[data-ab-toaster] li[data-enter]{animation:ab-toast-in .5s cubic-bezier(.22,1,.36,1)}
@keyframes ab-toast-in{from{opacity:0;translate:0 var(--in)}}
[data-ab-toaster] .ab-t-icon{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;margin-top:1px}
[data-ab-toaster] .ab-t-spin{flex:none;width:16px;height:16px;margin:2px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:ab-t-spin .7s linear infinite;opacity:.7}
@keyframes ab-t-spin{to{transform:rotate(360deg)}}
[data-ab-toaster] .ab-t-text{flex:1;min-width:0}
[data-ab-toaster] .ab-t-text b{display:block;font-weight:600}
[data-ab-toaster] .ab-t-text span{display:block;opacity:.7;margin-top:2px}
[data-ab-toaster] .ab-t-action{flex:none;font:inherit;font-weight:700;font-size:13px;border:0;border-radius:8px;padding:6px 10px;cursor:pointer}
[data-ab-toaster] .ab-t-x{flex:none;border:0;background:none;color:inherit;opacity:.5;cursor:pointer;padding:2px;margin:-2px -4px 0 0}
[data-ab-toaster] .ab-t-x:hover{opacity:1}
@media (prefers-reduced-motion:reduce){[data-ab-toaster] li{transition:opacity .2s}[data-ab-toaster] li[data-enter]{animation:none}[data-ab-toaster] .ab-t-spin{animation-duration:2s}}`}
      </style>
      <ol
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        onFocus={() => setExpanded(true)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setExpanded(false)}
        style={{ height: expanded ? Math.max(0, acc - gap) : live.length ? frontH : 0, transition: "height .45s cubic-bezier(.22,1,.36,1)" }}
      >
        {list.map((t) => {
          const i = live.indexOf(t);
          const hidden = t.leaving || i >= visible;
          // Collapsed: older toasts tuck behind the front one, peeking out 10px each. Expanded: a plain list.
          const dist = t.leaving || i < 0 ? 0 : expanded ? offsets.get(t.id) ?? 0 : i * 10;
          const y = (top ? 1 : -1) * dist;
          const scale = expanded || t.leaving ? 1 : 1 - Math.max(0, i) * 0.05;
          const type = t.type ?? "default";
          return (
            <li
              key={t.id}
              ref={(el) => {
                if (el) els.current.set(t.id, el);
                else els.current.delete(t.id);
              }}
              data-enter={Date.now() - t.createdAt < 600 ? "" : undefined}
              role={type === "error" ? "alert" : "status"}
              aria-live={type === "error" ? "assertive" : "polite"}
              onPointerDown={(e) => onDown(e, t.id)}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
              style={{
                [top ? "top" : "bottom"]: 0,
                zIndex: 100 - Math.max(0, i),
                background: dark ? "#1b1b1b" : "#fff",
                color: dark ? "#f5f5f5" : "#111",
                border: dark ? "1px solid #2a2a2a" : "1px solid #ececec",
                ["--in" as string]: top ? "-24px" : "24px",
                transform: `translateX(var(--sx, 0px)) translateY(${y}px) scale(${scale})`,
                transformOrigin: top ? "50% 100%" : "50% 0%",
                opacity: hidden ? 0 : 1,
                pointerEvents: hidden ? "none" : undefined,
                height: !expanded && i > 0 && !t.leaving ? frontH : undefined,
                overflow: "hidden",
              }}
            >
              {type === "loading" ? (
                <span className="ab-t-spin" aria-hidden="true" />
              ) : ICONS[type] ? (
                <span className="ab-t-icon" aria-hidden="true" style={{ background: TINT[type], color: "#fff" }}>
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{ICONS[type]}</svg>
                </span>
              ) : null}
              <div className="ab-t-text">
                <b>{t.message}</b>
                {t.description ? <span>{t.description}</span> : null}
              </div>
              {t.action ? (
                <button
                  type="button"
                  className="ab-t-action"
                  style={{ background: dark ? "#f5f5f5" : "#111", color: dark ? "#111" : "#fff" }}
                  onClick={() => {
                    t.action!.onClick();
                    toast.dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              ) : null}
              <button type="button" className="ab-t-x" aria-label="Dismiss" onClick={() => toast.dismiss(t.id)}>
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export default Toaster;
