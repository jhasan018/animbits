import type { CSSProperties, ReactNode } from "react";

export type Logo = {
  /** The company's name. Screen readers read it, and it's the image's alt text. */
  name: string;
  /** An image URL (SVG or PNG)… */
  src?: string;
  /** …or your own element, such as an inline SVG. */
  node?: ReactNode;
  /** Makes the logo a link. */
  href?: string;
};

export type LogoTone = "hover" | "always" | "never";
export type LogoMono = "grey" | "white" | "black";

/** Shared CSS for logo marks. `scope` is the component's attribute selector. */
export function logoCss(scope: string) {
  return `${scope} .ab-logo{display:flex;align-items:center;justify-content:center;height:var(--ab-logo-h);max-width:var(--ab-logo-w);color:inherit;text-decoration:none;transition:filter .35s ease,opacity .35s ease,transform .35s cubic-bezier(.22,1,.36,1)}
${scope} .ab-logo img{display:block;height:100%;width:auto;max-width:100%;object-fit:contain;-webkit-user-drag:none;user-select:none}
${scope} .ab-logo>span{display:flex;align-items:center;height:100%;max-width:100%}
${scope} .ab-logo>span>svg{height:100%;width:auto;max-width:100%}
${scope}[data-mono=grey] [data-tone] .ab-logo{filter:grayscale(1);opacity:.62}
${scope}[data-mono=white] [data-tone] .ab-logo{filter:grayscale(1) brightness(0) invert(1);opacity:.7}
${scope}[data-mono=black] [data-tone] .ab-logo{filter:grayscale(1) brightness(0);opacity:.7}
${scope} [data-tone=hover]:hover .ab-logo,${scope} [data-tone=hover]:focus-within .ab-logo,${scope} [data-tone=hover][data-on] .ab-logo{filter:none;opacity:1}
${scope}[data-mono=white] [data-tone=hover]:hover .ab-logo,${scope}[data-mono=white] [data-tone=hover]:focus-within .ab-logo,${scope}[data-mono=white] [data-tone=hover][data-on] .ab-logo{filter:grayscale(1) brightness(0) invert(1)}
${scope}[data-mono=black] [data-tone=hover]:hover .ab-logo,${scope}[data-mono=black] [data-tone=hover]:focus-within .ab-logo,${scope}[data-mono=black] [data-tone=hover][data-on] .ab-logo{filter:grayscale(1) brightness(0)}
${scope} [data-tone=never] .ab-logo{filter:none;opacity:1}
${scope} .ab-logo:focus-visible{outline:2px solid currentColor;outline-offset:6px;border-radius:4px}
@media (prefers-reduced-motion:reduce){${scope} .ab-logo{transition:none}}`;
}

export function logoVars(height: number, maxWidth: number): CSSProperties {
  return { ["--ab-logo-h" as string]: `${height}px`, ["--ab-logo-w" as string]: `${maxWidth}px` };
}

/** One logo: an image or your element, optionally a link. */
export function LogoMark({ logo, tabIndex, hidden }: { logo: Logo; tabIndex?: number; hidden?: boolean }) {
  const inner = logo.node ? (
    <span aria-hidden={hidden ? undefined : true}>{logo.node}</span>
  ) : logo.src ? (
    <img src={logo.src} alt={hidden ? "" : logo.name} draggable={false} loading="lazy" decoding="async" />
  ) : (
    <span style={{ fontWeight: 700, fontSize: "calc(var(--ab-logo-h) * .5)", whiteSpace: "nowrap" }}>{logo.name}</span>
  );
  const sr = logo.node && !hidden ? <span className="ab-sr">{logo.name}</span> : null;
  return logo.href ? (
    <a className="ab-logo" href={logo.href} tabIndex={tabIndex} aria-label={hidden ? undefined : logo.name}>
      {inner}
    </a>
  ) : (
    <span className="ab-logo">
      {inner}
      {sr}
    </span>
  );
}

export const srCss = (scope: string) =>
  `${scope} .ab-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}`;
