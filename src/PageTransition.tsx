"use client";

import Link from "next/link";
import { morphName } from "./lib/morph-name";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  createElement,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type ElementType,
  type MouseEvent,
  type ReactNode,
} from "react";

export type TransitionType = "fade" | "slide" | "rise" | "wipe" | "none";

type NavigateOptions = { type?: TransitionType; replace?: boolean; scroll?: boolean };

type Ctx = {
  navigate: (href: string, opts?: NavigateOptions) => void;
  back: (opts?: { type?: TransitionType }) => void;
};

const TransitionContext = createContext<Ctx | null>(null);

type PageTransitionProps = {
  children: ReactNode;
  /** Animation for the whole page. Elements wrapped in <Morph> move between pages on top of it. */
  type?: TransitionType;
  /** Length of the animation, in ms. */
  duration?: number;
  /** CSS easing for the animation. */
  easing?: string;
  /** Also animate the browser's back and forward buttons. */
  animateHistory?: boolean;
  /**
   * Longest time, in ms, to hold the old page on screen while the new one loads.
   * After this the animation runs anyway and the new page appears when it is ready.
   */
  maxWait?: number;
  /** Color of the cover used in browsers without View Transitions. Defaults to the page background. */
  fallbackColor?: string;
};

type VTDocument = Document & {
  startViewTransition?: (cb: () => Promise<void> | void) => { finished: Promise<void>; skipTransition: () => void };
};

const ATTR = "data-animbits-vt";
const DIR = "data-animbits-vt-dir";

function css(duration: number, easing: string) {
  const d = `${duration}ms`;
  const h = `html[${ATTR}]`;
  return `
${h}::view-transition-group(*){animation-duration:${d};animation-timing-function:${easing}}
${h}::view-transition-old(root),${h}::view-transition-new(root){animation-duration:${d};animation-timing-function:${easing}}
html[${ATTR}="none"]::view-transition-group(*),html[${ATTR}="none"]::view-transition-old(*),html[${ATTR}="none"]::view-transition-new(*){animation:none}
html[${ATTR}="slide"]::view-transition-old(root){animation-name:ab-vt-out-l}
html[${ATTR}="slide"]::view-transition-new(root){animation-name:ab-vt-in-r}
html[${ATTR}="slide"][${DIR}="back"]::view-transition-old(root){animation-name:ab-vt-out-r}
html[${ATTR}="slide"][${DIR}="back"]::view-transition-new(root){animation-name:ab-vt-in-l}
html[${ATTR}="rise"]::view-transition-old(root){animation-name:ab-vt-sink}
html[${ATTR}="rise"]::view-transition-new(root){animation-name:ab-vt-rise}
html[${ATTR}="wipe"]::view-transition-old(root){animation:none}
html[${ATTR}="wipe"]::view-transition-new(root){animation-name:ab-vt-wipe}
html[${ATTR}="wipe"][${DIR}="back"]::view-transition-new(root){animation-name:ab-vt-wipe-back}
@keyframes ab-vt-out-l{to{transform:translateX(-12%);opacity:0}}
@keyframes ab-vt-in-r{from{transform:translateX(12%);opacity:0}}
@keyframes ab-vt-out-r{to{transform:translateX(12%);opacity:0}}
@keyframes ab-vt-in-l{from{transform:translateX(-12%);opacity:0}}
@keyframes ab-vt-sink{to{transform:scale(0.96);opacity:0}}
@keyframes ab-vt-rise{from{transform:translateY(48px);opacity:0}}
@keyframes ab-vt-wipe{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}
@keyframes ab-vt-wipe-back{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
`;
}

function isModifiedClick(e: MouseEvent<HTMLAnchorElement>) {
  const t = e.currentTarget.getAttribute("target");
  return e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (t && t !== "_self") || e.currentTarget.hasAttribute("download");
}

/**
 * Animates navigation between pages of a Next.js App Router site.
 * Put it in your root layout around {children}, then use <TransitionLink> (or useTransitionRouter) to navigate.
 */
export default function PageTransition({
  children,
  type = "fade",
  duration = 450,
  easing = "cubic-bezier(0.65, 0, 0.35, 1)",
  animateHistory = true,
  maxWait = 1500,
  fallbackColor,
}: PageTransitionProps) {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const waiters = useRef<(() => void)[]>([]);
  const busy = useRef(false);
  // Our own record of visited URLs, to tell the back button from the forward button.
  const stack = useRef<{ urls: string[]; i: number }>({ urls: [], i: -1 });
  const settings = useRef({ type, duration, maxWait, fallbackColor });
  settings.current = { type, duration, maxWait, fallbackColor };

  useEffect(() => {
    const style = document.createElement("style");
    style.setAttribute("data-animbits-page-transition", "");
    style.textContent = css(duration, easing);
    document.head.appendChild(style);
    return () => style.remove();
  }, [duration, easing]);

  // The new page has committed: let the transition take its "after" snapshot.
  useEffect(() => {
    const st = stack.current;
    const here = window.location.pathname;
    if (st.i < 0) st.urls = [here], (st.i = 0);
    else if (st.urls[st.i] !== here) {
      if (st.urls[st.i - 1] === here) st.i--;
      else if (st.urls[st.i + 1] === here) st.i++;
      else (st.urls = [...st.urls.slice(0, st.i + 1), here]), st.i++;
    }
    if (pathRef.current === pathname) return;
    pathRef.current = pathname;
    const w = waiters.current;
    waiters.current = [];
    w.forEach((r) => r());
  }, [pathname]);

  /** Resolves once the pathname changes (or after maxWait, or right away if it already did). */
  const waitForPage = useCallback((from: string) => {
    return new Promise<void>((resolve) => {
      if (pathRef.current !== from) return resolve();
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        // Not requestAnimationFrame: browsers pause it while a view transition waits for its update.
        setTimeout(resolve, 0);
      };
      const timer = window.setTimeout(finish, settings.current.maxWait);
      waiters.current.push(finish);
    });
  }, []);

  const run = useCallback(
    (change: () => void, opts: { type?: TransitionType; dir: "forward" | "back"; samePath: boolean }) => {
      const kind = opts.type ?? settings.current.type;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const doc = document as VTDocument;
      if (kind === "none" || reduced || busy.current) {
        change();
        return;
      }
      const from = pathRef.current;
      const root = document.documentElement;
      busy.current = true;

      if (doc.startViewTransition) {
        root.setAttribute(ATTR, kind);
        root.setAttribute(DIR, opts.dir);
        let vt: ReturnType<NonNullable<VTDocument["startViewTransition"]>>;
        try {
          vt = doc.startViewTransition(() => {
            change();
            // Same path, different query: nothing to wait for but a render.
            return opts.samePath ? new Promise((r) => setTimeout(r, 120)) : waitForPage(from);
          });
        } catch {
          root.removeAttribute(ATTR);
          root.removeAttribute(DIR);
          busy.current = false;
          change();
          return;
        }
        vt.finished.finally(() => {
          root.removeAttribute(ATTR);
          root.removeAttribute(DIR);
          busy.current = false;
        });
        return;
      }

      // Fallback: fade a cover in, change page, fade it out.
      const half = Math.min(220, settings.current.duration / 2);
      const cover = document.createElement("div");
      cover.setAttribute("aria-hidden", "true");
      const bg = settings.current.fallbackColor || getComputedStyle(document.body).backgroundColor || "#fff";
      Object.assign(cover.style, {
        position: "fixed",
        inset: "0",
        zIndex: "2147483646",
        background: bg === "rgba(0, 0, 0, 0)" ? "#fff" : bg,
        opacity: "0",
        pointerEvents: "none",
        transition: `opacity ${half}ms ease`,
      } as CSSStyleDeclaration);
      document.body.appendChild(cover);
      requestAnimationFrame(() => (cover.style.opacity = "1"));
      window.setTimeout(async () => {
        change();
        if (!opts.samePath) await waitForPage(from);
        cover.style.opacity = "0";
        window.setTimeout(() => {
          cover.remove();
          busy.current = false;
        }, half + 40);
      }, half);
    },
    [waitForPage]
  );

  const navigate = useCallback(
    (href: string, opts: NavigateOptions = {}) => {
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) {
        window.location.assign(url.href);
        return;
      }
      const samePath = url.pathname === window.location.pathname;
      if (samePath && url.search === window.location.search && url.hash) {
        // In-page anchor: let the browser scroll.
        window.location.hash = url.hash;
        return;
      }
      run(() => (opts.replace ? router.replace(href, { scroll: opts.scroll }) : router.push(href, { scroll: opts.scroll })), {
        type: opts.type,
        dir: "forward",
        samePath,
      });
    },
    [router, run]
  );

  const back = useCallback(
    (opts: { type?: TransitionType } = {}) => run(() => router.back(), { type: opts.type, dir: "back", samePath: false }),
    [router, run]
  );

  // Browser back/forward. The URL has already changed but the page hasn't: hold the event back
  // from Next until the "before" snapshot is taken, then hand it over inside the transition.
  useEffect(() => {
    if (!animateHistory) return;
    const doc = document as VTDocument;
    const replayed = new WeakSet<Event>();
    const onPop = (e: PopStateEvent) => {
      if (replayed.has(e)) return;
      if (!doc.startViewTransition || busy.current) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      if (window.location.pathname === pathRef.current) return;
      const kind = settings.current.type;
      if (kind === "none") return;
      e.stopImmediatePropagation();
      const replay = () => {
        const again = new PopStateEvent("popstate", { state: e.state });
        replayed.add(again);
        window.dispatchEvent(again);
      };
      const from = pathRef.current;
      const root = document.documentElement;
      const reset = () => {
        root.removeAttribute(ATTR);
        root.removeAttribute(DIR);
        busy.current = false;
      };
      busy.current = true;
      root.setAttribute(ATTR, kind);
      const st = stack.current;
      root.setAttribute(DIR, st.urls[st.i + 1] === window.location.pathname ? "forward" : "back");
      try {
        doc
          .startViewTransition(() => {
            replay();
            return waitForPage(from);
          })
          .finished.finally(reset);
      } catch {
        reset();
        replay();
      }
    };
    // Capture phase on window runs before Next's own listener.
    window.addEventListener("popstate", onPop, true);
    return () => window.removeEventListener("popstate", onPop, true);
  }, [animateHistory, waitForPage]);

  const value = useMemo(() => ({ navigate, back }), [navigate, back]);
  return <TransitionContext.Provider value={value}>{children}</TransitionContext.Provider>;
}

/** push / replace / back with a transition. Falls back to the plain Next router outside <PageTransition>. */
export function useTransitionRouter() {
  const ctx = useContext(TransitionContext);
  const router = useRouter();
  return useMemo(
    () => ({
      push: (href: string, opts?: { type?: TransitionType; scroll?: boolean }) =>
        ctx ? ctx.navigate(href, opts) : router.push(href, { scroll: opts?.scroll }),
      replace: (href: string, opts?: { type?: TransitionType; scroll?: boolean }) =>
        ctx ? ctx.navigate(href, { ...opts, replace: true }) : router.replace(href, { scroll: opts?.scroll }),
      back: (opts?: { type?: TransitionType }) => (ctx ? ctx.back(opts) : router.back()),
    }),
    [ctx, router]
  );
}

type TransitionLinkProps = ComponentProps<typeof Link> & {
  /** Use a different animation for this link. */
  transition?: TransitionType;
};

/** A next/link that animates the navigation. It keeps prefetching, and modified clicks (new tab etc.) work as usual. */
export const TransitionLink = forwardRef<HTMLAnchorElement, TransitionLinkProps>(function TransitionLink(
  { transition, onClick, href, replace, scroll, ...rest },
  ref
) {
  const ctx = useContext(TransitionContext);
  return (
    <Link
      ref={ref}
      href={href}
      replace={replace}
      scroll={scroll}
      {...rest}
      onClick={(e) => {
        onClick?.(e);
        if (!ctx || e.defaultPrevented || isModifiedClick(e)) return;
        e.preventDefault();
        const url = typeof href === "string" ? href : hrefToString(href);
        ctx.navigate(url, { type: transition, replace, scroll: scroll ?? undefined });
      }}
    />
  );
});

function hrefToString(href: Exclude<ComponentProps<typeof Link>["href"], string>) {
  const u = href as { pathname?: string | null; query?: Record<string, unknown> | string | null; hash?: string | null; search?: string | null };
  let s = u.pathname || "";
  if (u.search) s += u.search.startsWith("?") ? u.search : `?${u.search}`;
  else if (u.query) {
    const q = typeof u.query === "string" ? u.query : new URLSearchParams(Object.entries(u.query).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, String(x)]) : v == null ? [] : [[k, String(v)]]))).toString();
    if (q) s += `?${q}`;
  }
  if (u.hash) s += u.hash.startsWith("#") ? u.hash : `#${u.hash}`;
  return s || "/";
}

export { morphName };

type MorphProps<T extends ElementType> = {
  /** Same name on both pages = the element moves from one to the other. Unique per page. */
  name: string;
  as?: T;
  children?: ReactNode;
  style?: CSSProperties;
} & Omit<ComponentProps<T>, "name" | "as" | "style" | "children">;

/**
 * An element that moves and resizes between pages, e.g. a card image on the list page
 * and the hero image on the detail page. Give both the same name.
 */
export function Morph<T extends ElementType = "div">({ name, as, style, children, ...rest }: MorphProps<T>) {
  return createElement(as || "div", { ...rest, style: { ...style, viewTransitionName: morphName(name) } }, children);
}
